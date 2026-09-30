'use client';

import { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const { currentLanguage, setLanguage, getSupportedLanguages } = useLanguage();
  const navigation = [
    { name: 'About', href: '#about' },
    { name: 'Domains', href: '#domains' },
    { name: 'Experiences', href: '#experiences' },
  ];

  return (
    <header className="site-header">
      <a className="brand-mark" href="#top" aria-label="Academic AI Assistant home"><span className="brand-symbol">AA</span><span>Academic<br />AI Assistant</span></a>
      <nav className={`site-nav ${isOpen ? 'is-open' : ''}`}>
        {navigation.map((item) => <a href={item.href} key={item.name} onClick={() => setIsOpen(false)}>{item.name}</a>)}
        <label className="language-select"><span className="sr-only">Language</span><select value={currentLanguage.code} onChange={(event) => { const language = getSupportedLanguages().find((item) => item.code === event.target.value); if (language) setLanguage(language); }}><option value={currentLanguage.code}>{currentLanguage.flag} {currentLanguage.name}</option>{getSupportedLanguages().filter((item) => item.code !== currentLanguage.code).map((language) => <option key={language.code} value={language.code}>{language.flag} {language.name}</option>)}</select></label>
        <a className="header-cta" href="#contact">Start a conversation <ArrowUpRight size={15} /></a>
      </nav>
      <button className="menu-toggle" onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close navigation' : 'Open navigation'}>{isOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
  );
}