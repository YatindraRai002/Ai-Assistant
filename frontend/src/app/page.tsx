'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Circle, CornerDownRight, MoveUpRight } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';

const domains = [
  ['01', 'Web development', 'Interfaces that make complex ideas feel immediate.'],
  ['02', 'AI / machine learning', 'Useful intelligence, grounded in the knowledge people trust.'],
  ['03', 'UI/UX & design', 'Quiet systems with a clear point of view.'],
  ['04', 'Competitive programming', 'Sharp thinking, practiced in public.'],
  ['05', 'Content & outreach', 'Stories that invite more people into the room.'],
  ['06', 'Events', 'Shared moments that turn curiosity into momentum.'],
];

const scenes = [
  { number: '01', title: 'Technical sessions', note: 'Learn out loud', tone: 'scene-ink' },
  { number: '02', title: 'Hackathons', note: 'Make the improbable', tone: 'scene-stone' },
  { number: '03', title: 'Field notes', note: 'Share the process', tone: 'scene-clay' },
];

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} viewport={{ once: true, amount: 0.2 }}>{children}</motion.div>;
}

function KnowledgeOrbit() {
  const areaRef = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 60, damping: 18 });
  const springY = useSpring(pointerY, { stiffness: 60, damping: 18 });
  const orbX = useTransform(springX, [-1, 1], [-16, 16]);
  const orbY = useTransform(springY, [-1, 1], [-12, 12]);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const bounds = areaRef.current?.getBoundingClientRect();
    if (!bounds) return;
    pointerX.set((event.clientX - bounds.left) / bounds.width * 2 - 1);
    pointerY.set((event.clientY - bounds.top) / bounds.height * 2 - 1);
  }

  return (
    <div ref={areaRef} onPointerMove={handlePointerMove} className="orbit-stage" aria-label="Abstract illustration of connected knowledge">
      <div className="orbit-grid" />
      <div className="orbit-cube" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
      <div className="orbit-tetra" aria-hidden="true" />
      <motion.div className="orbit-rings" style={{ x: orbX, y: orbY }}>
        <span className="orbit-ring orbit-ring-one" />
        <span className="orbit-ring orbit-ring-two" />
        <span className="orbit-ring orbit-ring-three" />
        <span className="orbit-core"><span>AA</span></span>
        <span className="orbit-node node-one" />
        <span className="orbit-node node-two" />
        <span className="orbit-node node-three" />
      </motion.div>
      <motion.div className="orbit-arch" style={{ x: useTransform(springX, [-1, 1], [10, -10]), y: useTransform(springY, [-1, 1], [8, -8]) }} />
      <span className="orbit-caption">A living knowledge system / 2026</span>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="site-shell">
      <Header />
      <main>
        <section className="hero-section" id="top">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">01 — A personal experiment / always open</p>
            <h1>Where questions<br /><em>find their way.</em></h1>
            <p className="hero-intro">A personal AI project exploring how thoughtful technology can make learning feel more human. Grounded in real documents, generous with context, and ready whenever curiosity arrives.</p>
            <a href="#domains" className="text-link">Explore the system <ArrowDownRight size={18} /></a>
          </div>
          <KnowledgeOrbit />
          <div className="hero-foot"><span>Scroll to enter</span><span className="hero-line" /></div>
        </section>

        <section className="manifesto-section section-wrap" id="about">
          <div className="section-marker"><span>02</span><span>About this project</span></div>
          <div className="manifesto-layout">
            <Reveal><h2>One mind.<br /><span>Many questions.</span></h2></Reveal>
            <div className="manifesto-aside">
              <p>I am building Academic AI Assistant as a hands-on study in language, learning, and interface design. The goal is simple: make complicated information feel calm, useful, and close at hand.</p>
              <a href="#contact" className="text-link">Meet the idea <MoveUpRight size={17} /></a>
            </div>
          </div>
          <div className="monolith" aria-hidden="true"><div className="monolith-face" /><div className="monolith-shadow" /></div>
        </section>

        <section className="domains-section section-wrap" id="domains">
          <div className="section-marker"><span>03</span><span>Domains</span></div>
          <div className="domains-heading"><Reveal><h2>One practice.<br /><em>Many directions.</em></h2></Reveal><p>A working index of the things I am learning, making, and putting into the world.</p></div>
          <div className="domain-list">
            {domains.map(([number, title, description]) => (
              <a className="domain-row" key={number} href="#contact">
                <span className="domain-number">{number}</span><span className="domain-title">{title}</span><span className="domain-description">{description}</span><ArrowUpRight className="domain-arrow" size={21} />
              </a>
            ))}
          </div>
        </section>

        <section className="scenes-section" id="experiences">
          <div className="section-wrap scenes-intro"><div className="section-marker"><span>04</span><span>Experiments</span></div><h2>Made to be<br /><em>felt in motion.</em></h2><p>Small studies in code, language, and the spaces between a question and its answer.</p></div>
          <div className="scene-track">
            {scenes.map((scene) => <article className={`scene-panel ${scene.tone}`} key={scene.number}><div className="scene-shape" /><span className="scene-number">{scene.number}</span><div className="scene-text"><p>{scene.note}</p><h3>{scene.title}</h3></div><CornerDownRight className="scene-icon" size={22} /></article>)}
          </div>
        </section>

        <section className="signal-section section-wrap" id="how-it-works">
          <div className="section-marker"><span>05</span><span>The signal</span></div>
          <div className="signal-layout"><h2>Useful by<br /><em>design.</em></h2><div><p>Built for the questions that do not fit inside a form. I am exploring English, Hindi, and the language that feels most natural, with a system that knows when a human perspective matters more.</p><div className="signal-stats"><span><strong>24/7</strong> availability</span><span><strong>10+</strong> languages</span><span><strong>95%</strong> accuracy</span></div></div></div>
          <div className="signal-line"><Circle size={9} fill="currentColor" /><span>A work in progress, translated into momentum.</span></div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

