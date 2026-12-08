import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

const MODE_CONFIG = {
  professional: {
    src: './bgm.mp3',
    defaultVolume: 1.0,
    modeText: 'ACHMAD PAHLEVY PORTFOLIO',
    trackText: 'BGM.MP3',
    bgClass: 'bg-[var(--color-persona-yellow)] hover:bg-[var(--color-persona-orange)]',
    accentColor: 'var(--color-persona-yellow)',
  },
  hobby: {
    src: './bgm_hobby.mp3',
    defaultVolume: 0.3,
    modeText: 'ME TIME ARCHIVE',
    trackText: 'BGM_HOBBY.MP3',
    bgClass: 'bg-[#00A8E8] hover:bg-white',
    accentColor: '#00A8E8',
  },
  metaverse: {
    src: './bgm_metaverse.mp3',
    defaultVolume: 0.5,
    modeText: 'PHANTOM THIEVES ARCHIVE',
    trackText: 'BGM_METAVERSE.MP3',
    bgClass: 'bg-[#e50000] hover:bg-white',
    accentColor: '#e50000',
  },
};

const MarqueeText = ({ modeText, trackText, isPlaying }) => (
  <div className="flex gap-16 px-8 whitespace-nowrap font-black text-black text-xl tracking-[0.2em] uppercase">
    <span>{isPlaying ? '🎵 NOW PLAYING' : '⏸️ PAUSED'}</span>
    <span>{modeText}</span>
    <span>🎵 {trackText} 🎵</span>
    <span>KLIK UNTUK {isPlaying ? 'PAUSE' : 'PLAY'}</span>
  </div>
);

const MusicPlayer = ({ mode = 'professional' }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumes, setVolumes] = useState({
    professional: MODE_CONFIG.professional.defaultVolume,
    hobby: MODE_CONFIG.hobby.defaultVolume,
    metaverse: MODE_CONFIG.metaverse.defaultVolume,
  });

  const audioRef = useRef(null);
  const isPlayingRef = useRef(false);
  const hasAutoPlayed = useRef(false);

  const currentConfig = MODE_CONFIG[mode] || MODE_CONFIG.professional;
  const volume = volumes[mode] ?? currentConfig.defaultVolume;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Sync audio source ONLY when mode changes (changing volume won't restart the track!)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.src = currentConfig.src;

    if (isPlayingRef.current) {
      audio.play().catch((e) => console.log('Audio play blocked:', e));
    }
  }, [mode, currentConfig.src]);

  // Sync volume smoothly without resetting playback position
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Attempt autoplay once on first user interaction
  useEffect(() => {
    const handleInteraction = () => {
      if (!hasAutoPlayed.current && audioRef.current && !isPlayingRef.current) {
        audioRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
            hasAutoPlayed.current = true;
          })
          .catch((err) => console.log('Autoplay blocked:', err));
      }
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleInteraction);

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
    };
  }, []);

  const togglePlay = (e) => {
    e.stopPropagation();

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
      hasAutoPlayed.current = true;
    }
  };

  const handleVolumeChange = (e) => {
    const newVol = parseFloat(e.target.value);
    setVolumes((prev) => ({ ...prev, [mode]: newVol }));
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
  };

  return (
    <div className="fixed top-0 left-0 w-full z-50 group">
      {/* The Angled Background Container */}
      <div
        className={`${currentConfig.bgClass} border-b-4 border-black shadow-[0_5px_0px_rgba(0,0,0,1)] transform -skew-x-12 scale-110 -ml-4 w-[110%] py-2 transition-colors duration-300 cursor-pointer overflow-hidden relative`}
        onClick={togglePlay}
      >
        {/* Scrolling Content */}
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
          className="flex w-max"
        >
          <MarqueeText
            modeText={currentConfig.modeText}
            trackText={currentConfig.trackText}
            isPlaying={isPlaying}
          />
          <MarqueeText
            modeText={currentConfig.modeText}
            trackText={currentConfig.trackText}
            isPlaying={isPlaying}
          />
        </motion.div>
      </div>

      {/* Volume Control */}
      <div
        className="absolute right-8 top-12 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform -skew-x-12 bg-black border-4 border-white p-2 flex items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-white font-black italic">VOL</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={handleVolumeChange}
          className="w-24 cursor-pointer accent-white"
          style={{ accentColor: currentConfig.accentColor }}
        />
      </div>

      {/* preload="none" agar file MP3 3-9MB tidak memblokir initial page load */}
      <audio ref={audioRef} loop preload="none" style={{ display: 'none' }} />
    </div>
  );
};

export default MusicPlayer;
