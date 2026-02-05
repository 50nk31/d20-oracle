import React, { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import './App.css';

// --- d20 Texture Generator ---
function D20Material({ isCrit, isDoom }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#050a08'; ctx.fillRect(0, 0, 1024, 1024);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 120px Arial';

    const color = isCrit ? '#ffd700' : (isDoom ? '#ff4444' : '#00ff88');

    for (let i = 0; i < 20; i++) {
      const x = (i % 4) * 256 + 128;
      const y = Math.floor(i / 4) * 200 + 100;
      ctx.fillStyle = color;
      ctx.fillText(i + 1, x, y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 110, y - 90, 220, 180);
    }
    return new THREE.CanvasTexture(canvas);
  }, [isCrit, isDoom]);

  return (
    <meshStandardMaterial 
      map={texture}
      color={isCrit ? "#fff" : (isDoom ? "#ff4444" : "#00ff88")}
      emissive={isCrit ? "#ffd700" : (isDoom ? "#ff0000" : "#00ff88")}
      emissiveIntensity={isCrit || isDoom ? 2 : 0.4}
      metalness={0.9} roughness={0.1}
    />
  );
}

function Dice({ isRolling, result }) {
  const meshRef = useRef();
  useFrame((state) => {
    if (meshRef.current) {
      if (isRolling) {
        meshRef.current.rotation.x += 0.5;
        meshRef.current.rotation.y += 0.5;
      } else {
        meshRef.current.rotation.y += 0.01;
      }
    }
  });
  return (
    <Float speed={3} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[1.2, 0]} />
        <D20Material isCrit={result === 20} isDoom={result === 1} />
      </mesh>
    </Float>
  );
}

function Background() {
  const container = useRef();
  useEffect(() => {
    const blobs = container.current.querySelectorAll('.blob');
    blobs.forEach(b => {
      gsap.to(b, {
        x: 'random(-150, 150)', y: 'random(-150, 150)',
        duration: 'random(5, 10)', repeat: -1, yoyo: true, ease: 'sine.inOut'
      });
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
    const handleKeyDown = (e) => {
      keys += e.key.toLowerCase();
      if (keys.endsWith('gold')) { setMode('gold'); keys = ''; }
      if (keys.endsWith('doom')) { setMode('doom'); keys = ''; }
      if (keys.endsWith('chaos')) { setMode('chaos'); keys = ''; }
      if (keys.endsWith('reset')) { setMode('normal'); keys = ''; }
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
      if (mode === 'gold') roll = 20;
      else if (mode === 'doom') roll = 1;
      else if (mode === 'chaos') roll = Math.random() > 0.5 ? 20 : 1;
      else roll = Math.floor(Math.random() * 20) + 1;

      setResult(roll);
      setIsRolling(false);
      
      if (roll === 20) {
        setStatus("ЗОЛОТОЙ КРИТ ✨");
        gsap.fromTo(flashRef.current, { opacity: 1, backgroundColor: "#ffd700" }, { opacity: 0, duration: 1.5 });
      } else if (roll === 1) {
        setStatus("АДСКИЙ ПРОВАЛ 💀");
        gsap.fromTo(flashRef.current, { opacity: 1, backgroundColor: "#ff0000" }, { opacity: 0, duration: 1 });
        gsap.to(".card", { x: 10, repeat: 5, yoyo: true, duration: 0.05 });
      } else {
        setStatus(roll >= dc ? "УСПЕХ" : "НЕУДАЧА");
      }
      setMode('normal');
    }, 1200);
  };

  return (
    <div className="app-wrapper">
      <div ref={flashRef} className="screen-flash" />
      <Background />
      
      <div className={`card ${result === 20 ? 'crit-border' : ''} ${result === 1 ? 'doom-border' : ''}`}>
        <div className="ui-id" style={{ 
          color: mode === 'gold' ? '#ffd700' : (mode === 'doom' ? '#ff4444' : (mode === 'chaos' ? '#ff00ff' : '#fff')),
          opacity: mode === 'normal' ? 0.4 : 1 
        }}>
          ORACLE // {mode.toUpperCase()} {mode !== 'normal' && "[ON]"}
        </div>
        
        <input className="input-field" placeholder="ВВЕДИТЕ ЗАПРОС..." value={question} onChange={e => setQuestion(e.target.value)} />
        
        <div className="dc-row">
          <span>СЛОЖНОСТЬ (DC)</span>
          <input type="number" className="dc-input" value={dc} onChange={e => setDc(Number(e.target.value))} />
        </div>

        <div className="canvas-container">
          <Canvas camera={{ position: [0, 0, 3.8], fov: 40 }}>
            <ambientLight intensity={1} />
            <pointLight position={[5, 5, 5]} intensity={2} />
            <Suspense fallback={null}>
              <Dice isRolling={isRolling} result={result} />
              <Environment preset="night" />
            </Suspense>
          </Canvas>
          {!isRolling && result && (
            <div className={`result-label ${result === 20 ? 'gold-text' : (result === 1 ? 'doom-text' : '')}`}>
              {result}
            </div>
          )}
        </div>

        <button className="btn-roll" onClick={handleRoll} disabled={isRolling}>
          {isRolling ? "АНАЛИЗ..." : "ВЫПОЛНИТЬ"}
        </button>

        <div className="status-msg">{status}</div>
      </div>
    </div>
  );
}
