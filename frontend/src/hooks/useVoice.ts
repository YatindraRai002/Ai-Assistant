import { useState, useCallback, useRef } from 'react';

export interface UseVoiceOptions {
  language?: string;
  onTranscription?: (text: string) => void;
  onError?: (error: string) => void;
}

export function useVoice(options: UseVoiceOptions = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { language = 'en', onTranscription, onError } = options;

  // Check browser support
  useState(() => {
    const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    const hasMediaRecorder = !!window.MediaRecorder;
    const hasWebSpeechAPI = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    
    setIsSupported(hasGetUserMedia && hasMediaRecorder && hasWebSpeechAPI);
  });

  // Start recording
  const startRecording = useCallback(async () => {
    if (!isSupported) {
      const errorMsg = 'Voice recording not supported in this browser';
      setError(errorMsg);
      onError?.(errorMsg);
      return;
    }

    try {
      setError(null);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());

        // Transcribe audio if callback provided
        if (onTranscription) {
          try {
            const transcription = await transcribeAudio(audioBlob);
            onTranscription(transcription);
          } catch (transcriptionError) {
            const errorMsg = 'Failed to transcribe audio';
            setError(errorMsg);
            onError?.(errorMsg);
          }
        }
      };

      mediaRecorder.start();
      setIsRecording(true);

    } catch (error) {
      const errorMsg = 'Failed to start recording';
      setError(errorMsg);
      onError?.(errorMsg);
      console.error('Recording error:', error);
    }
  }, [isSupported, onTranscription, onError]);

  // Stop recording
  const stopRecording = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || !isRecording) {
        resolve(null);
        return;
      }

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setIsRecording(false);
        resolve(audioBlob);
      };

      mediaRecorderRef.current.stop();
    });
  }, [isRecording]);

  // Play audio
  const playAudio = useCallback((audioUrl: string) => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    try {
      setError(null);
      
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        const errorMsg = 'Failed to play audio';
        setError(errorMsg);
        onError?.(errorMsg);
      };

      audio.play();

    } catch (error) {
      const errorMsg = 'Failed to play audio';
      setError(errorMsg);
      onError?.(errorMsg);
      console.error('Audio playback error:', error);
    }
  }, [isPlaying, onError]);

  // Stop audio
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  }, []);

  // Text to speech
  const textToSpeech = useCallback(async (text: string, voice?: string) => {
    try {
      setError(null);

      // Use Web Speech API if available
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Set voice if specified
        if (voice) {
          const voices = speechSynthesis.getVoices();
          const selectedVoice = voices.find(v => v.name === voice);
          if (selectedVoice) {
            utterance.voice = selectedVoice;
          }
        }

        // Set language
        utterance.lang = language;

        // Set speech parameters
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.volume = 1;

        return new Promise<void>((resolve, reject) => {
          utterance.onend = () => resolve();
          utterance.onerror = (error) => reject(error);
          
          speechSynthesis.speak(utterance);
        });
      } else {
        // Fallback to server-side TTS
        const response = await fetch('/api/ai/text-to-speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          },
          body: JSON.stringify({
            text,
            language,
            voice
          })
        });

        if (!response.ok) {
          throw new Error('TTS request failed');
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        playAudio(audioUrl);
      }

    } catch (error) {
      const errorMsg = 'Failed to convert text to speech';
      setError(errorMsg);
      onError?.(errorMsg);
      console.error('TTS error:', error);
    }
  }, [language, playAudio, onError]);

  // Transcribe audio using Web Speech API
  const transcribeAudio = useCallback((audioBlob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        reject(new Error('Speech recognition not supported'));
        return;
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        resolve(transcript);
      };

      recognition.onerror = (event: any) => {
        reject(new Error(`Speech recognition error: ${event.error}`));
      };

      recognition.onend = () => {
        // Recognition ended
      };

      // Start recognition
      recognition.start();

      // For audio blob, we would need to convert it to audio and play it
      // This is a simplified version - in production, you'd use the server-side transcription
      setTimeout(() => {
        recognition.stop();
        reject(new Error('Audio transcription not fully implemented for blob input'));
      }, 1000);
    });
  }, [language]);

  // Get available voices
  const getAvailableVoices = useCallback(() => {
    if ('speechSynthesis' in window) {
      return speechSynthesis.getVoices();
    }
    return [];
  }, []);

  // Get supported languages
  const getSupportedLanguages = useCallback(() => {
    return [
      { code: 'en', name: 'English' },
      { code: 'hi', name: 'Hindi' },
      { code: 'ta', name: 'Tamil' },
      { code: 'te', name: 'Telugu' },
      { code: 'kn', name: 'Kannada' },
      { code: 'ml', name: 'Malayalam' },
      { code: 'bn', name: 'Bengali' },
      { code: 'gu', name: 'Gujarati' },
      { code: 'mr', name: 'Marathi' },
      { code: 'pa', name: 'Punjabi' }
    ];
  }, []);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [isRecording]);

  return {
    isRecording,
    isPlaying,
    isSupported,
    error,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio,
    textToSpeech,
    transcribeAudio,
    getAvailableVoices,
    getSupportedLanguages,
    cleanup
  };
}