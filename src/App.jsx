import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import MusicPlayer from './components/MusicPlayer';
import ModeTransition from './components/ModeTransition';

// Code splitting: library berat (Three.js, Recharts, Arcade Games) hanya dimuat saat dibutuhkan
const ProjectGallery = lazy(() => import('./components/ProjectGallery'));
const About = lazy(() => import('./components/About'));
const Experience = lazy(() => import('./components/Experience'));
const HobbyMode = lazy(() => import('./pages/HobbyMode'));
const MetaverseMode = lazy(() => import('./pages/MetaverseMode'));

const LoadingFallback = ({ label = 'LOADING...' }) => (
  <div className="min-h-[60vh] w-full flex items-center justify-center">
    <div className="bg-black text-[var(--color-persona-yellow)] border-4 border-white px-6 py-3 font-black italic text-xl md:text-2xl tracking-widest transform -skew-x-12 shadow-[6px_6px_0_var(--color-persona-orange)] animate-pulse">
      <span className="inline-block skew-x-12">{label}</span>
    </div>
  </div>
);

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [hasVisitedProjects, setHasVisitedProjects] = useState(false);
  const [mode, setMode] = useState('professional'); // 'professional' | 'hobby' | 'metaverse'
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [pendingMode, setPendingMode] = useState(null);
  const sfxRef = useRef(null);
  const glassSfxRef = useRef(null);
  const hobbySfxRef = useRef(null);

  // Perbaikan critical bug: reset isTransitioning lewat useEffect + cleanup (bukan di dalam JSX render!)
  useEffect(() => {
    if (!isTransitioning) return;
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 1600);
    return () => clearTimeout(timer);
  }, [isTransitioning]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'projects' && !hasVisitedProjects) {
      setHasVisitedProjects(true);
    }
  };

  const switchMode = (newMode) => {
    if (newMode === mode || isTransitioning) return;

    if (newMode === 'metaverse' && glassSfxRef.current) {
      glassSfxRef.current.currentTime = 0;
      glassSfxRef.current.play().catch((e) => console.log('SFX block', e));
    } else if (newMode === 'hobby' && hobbySfxRef.current) {
      hobbySfxRef.current.currentTime = 0;
      hobbySfxRef.current.play().catch((e) => console.log('SFX block', e));
    } else if (newMode === 'professional' && sfxRef.current) {
      sfxRef.current.currentTime = 0;
      sfxRef.current.play().catch((e) => console.log('SFX block', e));
    }

    setPendingMode(newMode);
    setIsTransitioning(true);
  };

  const onTransitionHalfway = () => {
    setMode(pendingMode);
    if (pendingMode === 'hobby') {
      document.body.style.backgroundColor = '#050505';
    } else if (pendingMode === 'metaverse') {
      document.body.style.backgroundColor = '#1a0000';
    } else {
      document.body.style.backgroundColor = '#000000';
    }
  };

  const btnStyles = {
    professional: {
      bg: 'bg-yellow-400 text-black border-black hover:bg-black hover:text-yellow-400',
      shadow: 'shadow-[-4px_4px_0_#fff] md:shadow-[4px_4px_0_#fff]',
      text: 'PRO MODE',
    },
    hobby: {
      bg: 'bg-[#00A8E8] text-white border-white hover:bg-white hover:text-[#00A8E8]',
      shadow: 'shadow-[-4px_4px_0_#00A8E8] md:shadow-[4px_4px_0_#00A8E8]',
      text: 'ME TIME',
    },
    metaverse: {
      bg: 'bg-[#e50000] text-white border-white hover:bg-white hover:text-[#e50000]',
      shadow: 'shadow-[-4px_4px_0_#e50000] md:shadow-[4px_4px_0_#e50000]',
      text: 'METAVERSE',
    },
  };

  return (
    <div
      className={`min-h-screen relative overflow-hidden transition-colors duration-1000 ${
        mode === 'hobby' ? 'bg-[#050505]' : mode === 'metaverse' ? 'bg-[#1a0000]' : 'bg-black'
      }`}
    >
      <ModeTransition
        isTriggered={isTransitioning}
        onComplete={onTransitionHalfway}
        targetMode={pendingMode}
      />

      {/* Button Switch Mode */}
      <div className="fixed bottom-24 right-0 md:bottom-12 md:right-12 z-50 flex flex-col items-end gap-3 pointer-events-none">
        {['professional', 'hobby', 'metaverse'].map(
          (m) =>
            mode !== m && (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={`pointer-events-auto flex items-center gap-2 pl-3 pr-5 py-2 md:px-6 md:py-3 font-black italic uppercase tracking-wider border-2 border-r-0 md:border-r-2 transition-transform duration-500 ease-out translate-x-[calc(100%-2rem)] hover:translate-x-0 rounded-l-xl md:rounded-none ${btnStyles[m].bg} ${btnStyles[m].shadow}`}
              >
                <span className="text-sm md:hidden">◀</span>
                <span className="whitespace-nowrap text-sm md:text-base">{btnStyles[m].text}</span>
              </button>
            )
        )}
      </div>

      {/* Music Player handles its own mode styling */}
      <MusicPlayer mode={mode} />

      {mode === 'professional' ? (
        <>
          {/* Sunburst background */}
          <div className="bg-sunburst"></div>

          {/* Global CRT Overlay */}
          <div className="crt-overlay"></div>

          <Navbar activeTab={activeTab} setActiveTab={handleTabChange} />

          <main className="pt-10 md:pt-20 px-4 md:pl-12 w-full md:pr-[300px] lg:pr-[450px] relative z-10 pb-32 md:pb-20">
            {activeTab === 'home' && <Hero />}

            {/* Lazy-mount 3D WebGL hanya saat Projects pertama kali dibuka, lalu tetap hidup agar perpindahan tab selanjutnya mulus */}
            {hasVisitedProjects && (
              <div className={activeTab === 'projects' ? 'block' : 'hidden'}>
                <Suspense fallback={<LoadingFallback label="LOADING 3D GALLERY..." />}>
                  <ProjectGallery isActive={activeTab === 'projects'} />
                </Suspense>
              </div>
            )}

            {activeTab === 'about' && (
              <Suspense fallback={<LoadingFallback label="LOADING STATS..." />}>
                <About />
              </Suspense>
            )}

            {activeTab === 'history' && (
              <Suspense fallback={<LoadingFallback label="LOADING HISTORY..." />}>
                <Experience />
              </Suspense>
            )}
          </main>

          {/* Decorative background elements */}
          <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0 overflow-hidden">
            <div className="absolute top-1/4 left-[-10%] w-[120%] h-32 bg-black opacity-10 transform -rotate-12 blur-3xl"></div>
            <div className="absolute bottom-1/4 left-[-10%] w-[120%] h-64 bg-white opacity-20 transform rotate-6 blur-2xl"></div>
          </div>
        </>
      ) : mode === 'hobby' ? (
        <Suspense fallback={<LoadingFallback label="ENTERING ME TIME..." />}>
          <HobbyMode />
        </Suspense>
      ) : (
        <Suspense fallback={<LoadingFallback label="ENTERING METAVERSE..." />}>
          <MetaverseMode />
        </Suspense>
      )}

      {/* SFX Audio — preload="none" agar tidak menghambat initial load */}
      <audio ref={sfxRef} src="./transition-sfx.mp3" preload="none" style={{ display: 'none' }} />
      <audio ref={glassSfxRef} src="./glass-sfx.mp3" preload="none" style={{ display: 'none' }} />
      <audio ref={hobbySfxRef} src="./hobby-sfx.mp3" preload="none" style={{ display: 'none' }} />
    </div>
  );
}

export default App;
