'use client';

import { ArrowUpRight, Instagram, Linkedin, Github } from 'lucide-react';

export function Footer() {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-orbit" aria-hidden="true"><span /><span /><span /><b>AA</b></div>
      <div className="footer-inner">
        <p className="eyebrow">06 — A note from the maker</p>
        <h2>Let&apos;s<br /><em>build something.</em></h2>
        <div className="footer-contact"><p>Have a question, a thoughtful critique, or an idea worth testing?</p><a href="mailto:hello@academic-ai.com" className="text-link">Say hello <ArrowUpRight size={17} /></a></div>
        <div className="footer-bottom"><span>© 2026 Academic AI Assistant · Personal project</span><span>Last updated September 30, 2026</span><div className="footer-socials"><a href="#contact" aria-label="Instagram"><Instagram size={16} /></a><a href="#contact" aria-label="LinkedIn"><Linkedin size={16} /></a><a href="#contact" aria-label="GitHub"><Github size={16} /></a></div></div>
      </div>
    </footer>
  );
}