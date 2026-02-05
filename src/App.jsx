import React, { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import './App.css';

// --- ИСПРАВЛЕННЫЙ МАТЕРИАЛ (Яркие цвета и свечение) ---
function D20Material({ isCrit, isDoom, mode }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#050a08'; ctx.fillRect(0, 0, 1024, 1024);

    let textColor = '#00ff88';
    if (isCrit || mode === 'gold' || mode === 'nya' || mode === 'money') textColor = '#ffd700';
    if (isDoom || mode === 'doom' || mode === 'zxc') textColor = '#ff0000';
    if (mode === 'pivo') textColor = '#ffaa00';
    if (mode === 'chaos') textColor = '#ff00ff';

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 130px Arial';
    for (let i = 0; i < 20; i++) {
      const x = (i % 4) * 256 + 128;
      const y = Math.floor(i / 4) * 200 + 100;
      ctx.fillStyle = textColor;
      ctx.fillText(i + 1, x, y);
      ctx.strokeStyle = textColor; ctx.lineWidth = 4;
      ctx.strokeRect(x - 110, y - 90, 220, 180);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }, [isCrit, isDoom, mode]);

  const emissiveColor = useMemo(() => {
    if (isCrit || mode === 'gold') return new THREE.Color('#ffd700');
    if (isDoom || mode === 'doom' || mode === 'zxc') return new THREE.Color('#ff0000');
    if (mode === 'pivo') return new THREE.Color('#ffaa00');
    if (mode === 'chaos') return new THREE.Color('#ff00ff');
    return new THREE.Color('#00ff88');
  }, [isCrit, isDoom, mode]);

  return (
    <meshStandardMaterial 
      map={texture} 
      emissive={emissiveColor}
      emissiveIntensity={isCrit || isDoom || mode !== 'normal' ? 6 : 1.2}
      metalness={0.9} 
      roughness={0.1}
    />
  );
}

function Dice({ isRolling, result, mode }) {
  const meshRef = useRef();
  useFrame(() => {
    if (meshRef.current) {
      if (isRolling) {
        const s = mode === 'chaos' ? 0.8 : 0.4;
        meshRef.current.rotation.x += s; meshRef.current.rotation.y += s;
      } else {
        meshRef.current.rotation.y += 0.01;
      }
    }
  });
  return (
    <Float speed={mode === 'zxc' ? 0.2 : 3} rotationIntensity={0.5}>
      <mesh ref={meshRef} rotation={mode === 'nya' ? [0, 0.5, 0.5] : [0, 0, 0]}>
        {mode === 'flat' ? <planeGeometry args={[2, 2]} /> : <icosahedronGeometry args={[1.2, 0]} />}
        <D20Material isCrit={result === 20} isDoom={result === 1} mode={mode} />
      </mesh>
    </Float>
  );
}

function Background() {
  const container = useRef();
  useEffect(() => {
    const blobs = container.current.querySelectorAll('.blob');
    blobs.forEach(b => {
      gsap.to(b, { x: 'random(-150, 150)', y: 'random(-150, 150)', duration: 'random(5, 10)', repeat: -1, yoyo: true, ease: 'sine.inOut' });
    });
  }, []);
  return (
    <div ref={container} className="bg-vignette">
      <div className="blob" style={{ top: '10%', left: '10%' }} />
      <div className="blob" style={{ bottom: '10%', right: '10%', background: 'radial-gradient(circle, rgba(255, 215, 0, 0.05) 0%, transparent 70%)' }} />
    </div>
  );
}

export default function App() {
  const [question, setQuestion] = useState('');
  const [dc, setDc] = useState(10);
  const [result, setResult] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('normal'); 
  const flashRef = useRef();

  useEffect(() => {
    let keys = '';
    const codes = ['gold', 'doom', 'chaos', 'pivo', 'scam', 'zxc', 'nya', 'money', 'flat', 'reset'];
    const handleKeyDown = (e) => {
      keys += e.key.toLowerCase();
      codes.forEach(c => { if (keys.endsWith(c)) { setMode(c === 'reset' ? 'normal' : c); keys = ''; }});
      if (keys.length > 10) keys = keys.substring(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleRoll = () => {
    if (!question.trim()) return;
    setIsRolling(true); setResult(null); setStatus('');

    setTimeout(() => {
      let roll;
      if (['gold', 'nya', 'money'].includes(mode)) roll = 20;
      else if (['doom', 'zxc'].includes(mode)) roll = 1;
      else if (mode === 'chaos') roll = Math.random() > 0.5 ? 20 : 1;
      else if (mode === 'pivo') roll = Math.floor(Math.random() * 10) + 11;
      else if (mode === 'scam') roll = Math.max(1, dc - 1);
      else roll = Math.floor(Math.random() * 20) + 1;

      setResult(roll);
      setIsRolling(false);
      
      if (roll === 20) {
        setStatus(mode === 'nya' ? "UWU ТЫ СУПЕР-САМЕЦ 💞" : "НА ЛАКИЧАХ");
        gsap.fromTo(flashRef.current, { opacity: 0.8, backgroundColor: "#ffd700" }, { opacity: 0, duration: 1.5, ease: "power2.out" });
      } else if (roll === 1) {
        setStatus(mode === 'zxc' ? "Я ГУЛЬ 1000-7" : "ПЛАКИ-ПЛАКИ");
        gsap.fromTo(flashRef.current, { opacity: 0.8, backgroundColor: "#ff0000" }, { opacity: 0, duration: 1, ease: "power2.in" });
        gsap.to(".card", { x: 10, repeat: 5, yoyo: true, duration: 0.05, clearProps: "x" });
      } else {
        const sPhrases = ["УСПЕХ", "КРАСАВА", "СКИЛЛ"];
        const fPhrases = ["ПОПУСТИЛСЯ", "ЛАШАРА", "ПРОВАЛ"];
        setStatus(roll >= dc ? sPhrases[Math.floor(Math.random() * sPhrases.length)] : fPhrases[Math.floor(Math.random() * fPhrases.length)]);
      }
      if (mode !== 'flat') setMode('normal');
    }, 1200);
  };

  return (
    <div className={`app-wrapper mode-${mode}`}>
      <div ref={flashRef} className="screen-flash" />
      <Background />
      <div className={`card ${result === 20 ? 'crit-border' : ''} ${result === 1 ? 'doom-border' : ''}`}>
        <div className="ui-id" style={{ opacity: mode === 'normal' ? 0.4 : 1, color: (mode !== 'normal' || result === 20) ? '#ffd700' : '#fff' }}>
          {mode === 'normal' ? "ORACLE // VER_4.0" : `SYSTEM // ${mode.toUpperCase()} ACTIVE`}
        </div>
        <input className="input-field" placeholder="ЗАДАЙ ВОПРОС..." value={question} onChange={e => setQuestion(e.target.value)} />
        <div className="dc-row"><span>СЛОЖНОСТЬ (DC)</span><input type="number" className="dc-input" value={dc} onChange={e => setDc(Number(e.target.value))} /></div>
        <div className="canvas-container">
          <Canvas camera={{ position: [0, 0, 3.8], fov: 40 }} gl={{ antialias: true }}>
            <ambientLight intensity={1} /><pointLight position={[5, 5, 5]} intensity={2} />
            <Suspense fallback={null}><Dice isRolling={isRolling} result={result} mode={mode} /><Environment preset="night" /></Suspense>
          </Canvas>
          {!isRolling && result && <div className={`result-label ${result === 20 ? 'gold-text' : (result === 1 ? 'doom-text' : '')}`}>{result}</div>}
        </div>
        <button className="btn-roll" onClick={handleRoll} disabled={isRolling}>
          {mode === 'money' ? "КУПИТЬ КУРС" : (isRolling ? "АНАЛИЗ..." : "ВЫПОЛНИТЬ")}
        </button>
        <div className="status-msg">{status}</div>
      </div>
    </div>
  );
}
