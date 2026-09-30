-- Initialize the Academic AI Assistant database
-- This file is executed when the PostgreSQL container starts

-- Create database if it doesn't exist
SELECT 'CREATE DATABASE academic_ai_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'academic_ai_db')\gexec

-- Connect to the database
\c academic_ai_db;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- Create custom types
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('STUDENT', 'PARENT', 'ADMIN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE staff_role AS ENUM ('SUPPORT', 'ADMIN', 'MANAGER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE session_status AS ENUM ('ACTIVE', 'ESCALATED', 'CLOSED', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE message_type AS ENUM ('TEXT', 'VOICE', 'FILE', 'IMAGE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE message_sender AS ENUM ('USER', 'BOT', 'STAFF');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE message_status AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE document_status AS ENUM ('UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM ('CHAT_ESCALATION', 'SYSTEM_UPDATE', 'MAINTENANCE', 'SECURITY_ALERT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_institutions_domain ON institutions(domain);
CREATE INDEX IF NOT EXISTS idx_institutions_email ON institutions(email);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_institution ON users(institution_id);
CREATE INDEX IF NOT EXISTS idx_staff_email ON staff(email);
CREATE INDEX IF NOT EXISTS idx_staff_institution ON staff(institution_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_session_id ON chat_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_institution ON chat_sessions(institution_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_status ON chat_sessions(status);
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_documents_institution ON documents(institution_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_faqs_institution ON faqs(institution_id);
CREATE INDEX IF NOT EXISTS idx_faqs_language ON faqs(language);
CREATE INDEX IF NOT EXISTS idx_analytics_institution ON analytics(institution_id);
CREATE INDEX IF NOT EXISTS idx_analytics_date ON analytics(date);

-- Create full-text search indexes
CREATE INDEX IF NOT EXISTS idx_documents_text_search ON documents USING gin(to_tsvector('english', extracted_text));
CREATE INDEX IF NOT EXISTS idx_faqs_question_search ON faqs USING gin(to_tsvector('english', question));
CREATE INDEX IF NOT EXISTS idx_faqs_answer_search ON faqs USING gin(to_tsvector('english', answer));

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_chat_sessions_institution_status ON chat_sessions(institution_id, status);
CREATE INDEX IF NOT EXISTS idx_messages_session_created ON messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_documents_institution_status ON documents(institution_id, status);

-- Create function for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_institutions_updated_at BEFORE UPDATE ON institutions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chat_sessions_updated_at BEFORE UPDATE ON chat_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_faqs_updated_at BEFORE UPDATE ON faqs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_analytics_updated_at BEFORE UPDATE ON analytics FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function for soft delete
CREATE OR REPLACE FUNCTION soft_delete()
RETURNS TRIGGER AS $$
BEGIN
    NEW.is_active = false;
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create view for active institutions
CREATE OR REPLACE VIEW active_institutions AS
SELECT * FROM institutions WHERE is_active = true;

-- Create view for active users
CREATE OR REPLACE VIEW active_users AS
SELECT * FROM users WHERE is_active = true;

-- Create view for active staff
CREATE OR REPLACE VIEW active_staff AS
SELECT * FROM staff WHERE is_active = true;

-- Create view for active FAQs
CREATE OR REPLACE VIEW active_faqs AS
SELECT * FROM faqs WHERE is_active = true;

-- Create view for chat session statistics
CREATE OR REPLACE VIEW chat_session_stats AS
SELECT 
    institution_id,
    COUNT(*) as total_sessions,
    COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active_sessions,
    COUNT(CASE WHEN status = 'ESCALATED' THEN 1 END) as escalated_sessions,
    COUNT(CASE WHEN status = 'CLOSED' THEN 1 END) as closed_sessions,
    AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/60) as avg_session_duration_minutes
FROM chat_sessions
GROUP BY institution_id;

-- Create view for message statistics
CREATE OR REPLACE VIEW message_stats AS
SELECT 
    session_id,
    COUNT(*) as total_messages,
    COUNT(CASE WHEN sender = 'USER' THEN 1 END) as user_messages,
    COUNT(CASE WHEN sender = 'BOT' THEN 1 END) as bot_messages,
    COUNT(CASE WHEN sender = 'STAFF' THEN 1 END) as staff_messages,
    MIN(created_at) as first_message_at,
    MAX(created_at) as last_message_at
FROM messages
GROUP BY session_id;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE academic_ai_db TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO postgres;

-- Insert sample data for development
INSERT INTO institutions (id, name, domain, email, description, settings) VALUES
('inst_1', 'Delhi Public School', 'dps.example.com', 'admin@dps.example.com', 'Leading educational institution in Delhi', '{"theme": {"primary": "#3b82f6", "secondary": "#64748b"}, "languages": ["en", "hi"], "businessHours": {"start": "09:00", "end": "17:00", "timezone": "Asia/Kolkata"}}'),
('inst_2', 'IIT Delhi', 'iitd.example.com', 'admin@iitd.example.com', 'Premier engineering institute', '{"theme": {"primary": "#dc2626", "secondary": "#64748b"}, "languages": ["en", "hi", "ta"], "businessHours": {"start": "08:00", "end": "18:00", "timezone": "Asia/Kolkata"}}')
ON CONFLICT (domain) DO NOTHING;

-- Insert sample FAQs
INSERT INTO faqs (id, institution_id, question, answer, category, language, keywords) VALUES
('faq_1', 'inst_1', 'What are the admission requirements?', 'Admission requirements include: 1) Completed application form, 2) Previous academic records, 3) Entrance exam scores, 4) Interview performance. Please visit our admissions page for detailed information.', 'Admissions', 'en', ARRAY['admission', 'requirements', 'application', 'entrance', 'exam']),
('faq_2', 'inst_1', 'What is the fee structure?', 'Our fee structure varies by grade level. Please contact the admissions office at +91-11-12345678 or email admissions@dps.example.com for detailed fee information.', 'Fees', 'en', ARRAY['fee', 'structure', 'payment', 'cost', 'tuition']),
('faq_3', 'inst_1', 'What are the school timings?', 'School timings are: Monday to Friday 8:00 AM to 3:00 PM, Saturday 8:00 AM to 12:00 PM. Extended hours are available for after-school activities.', 'General', 'en', ARRAY['timings', 'hours', 'schedule', 'time']),
('faq_4', 'inst_1', 'प्रवेश की आवश्यकताएं क्या हैं?', 'प्रवेश की आवश्यकताओं में शामिल हैं: 1) पूर्ण आवेदन पत्र, 2) पिछले शैक्षणिक रिकॉर्ड, 3) प्रवेश परीक्षा स्कोर, 4) साक्षात्कार प्रदर्शन। विस्तृत जानकारी के लिए कृपया हमारे प्रवेश पृष्ठ पर जाएं।', 'Admissions', 'hi', ARRAY['प्रवेश', 'आवश्यकताएं', 'आवेदन', 'परीक्षा'])
ON CONFLICT (id) DO NOTHING;

COMMIT;

