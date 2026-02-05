import React, { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import './App.css';

// --- Твой Генератор текстуры ---
function D20Material({ isCrit }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#050a08'; 
    ctx.fillRect(0, 0, 1024, 1024);
    
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 120px Inter, Arial';

    for (let i = 0; i < 20; i++) {
      const x = (i % 4) * 256 + 128;
      const y = Math.floor(i / 4) * 200 + 100;
      ctx.fillStyle = isCrit ? '#ffd700' : '#00ff88';
      ctx.fillText(i + 1, x, y);
      ctx.strokeStyle = isCrit ? '#ffd700' : 'rgba(0, 255, 136, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 110, y - 90, 220, 180);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }, [isCrit]);

  return (
    <meshStandardMaterial 
      map={texture}
      color={isCrit ? "#fff" : "#00ff88"}
      emissive={isCrit ? "#ffd700" : "#00ff88"}
      emissiveIntensity={isCrit ? 2 : 0.4}
      metalness={0.9}
      roughness={0.1}
    />
  );
}

// --- Твой Компонент Куба ---
function Dice({ isRolling, result }) {
  const meshRef = useRef();
  const isCrit = result === 20;

  useFrame(() => {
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
        <D20Material isCrit={isCrit} />
      </mesh>
    </Float>
  );
}

// --- Твой Фон ---
function Background() {
  const container = useRef();
  useEffect(() => {
    const blobs = container.current.querySelectorAll('.blob');
    blobs.forEach(b => {
      gsap.to(b, {
        x: 'random(-150, 150)',
        y: 'random(-150, 150)',
        duration: 'random(5, 10)',
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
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
  const [cheatActive, setCheatActive] = useState(false);

  const flashRef = useRef(); // Реф для вспышки

  useEffect(() => {
    let keys = '';
    const handleKeyDown = (e) => {
      keys += e.key.toLowerCase();
      if (keys.endsWith('gold')) {
        setCheatActive(true);
        keys = ''; 
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleRoll = () => {
    if (!question.trim()) return;
    setIsRolling(true);
    setResult(null);
    setStatus('');

    setTimeout(() => {
      const roll = cheatActive ? 20 : Math.floor(Math.random() * 20) + 1;
      setResult(roll);
      setIsRolling(false);
      setCheatActive(false); 
      
      if (roll === 20) {
        setStatus("ЗОЛОТОЙ КРИТ ✨");
        // ЭПИЧНАЯ ВСПЫШКА НА ВЕСЬ ЭКРАН
        gsap.fromTo(flashRef.current, 
          { opacity: 1, backgroundColor: "#ffd700" }, 
          { opacity: 0, duration: 1.5, ease: "power2.out" }
        );
      }
      else if (roll === 1) setStatus("СИСТЕМНЫЙ СБОЙ 💀");
      else setStatus(roll >= dc ? "УСПЕХ" : "НЕУДАЧА");
    }, 1200);
  };

  return (
    <div className="app-wrapper">
      {/* ЭКРАН ВСПЫШКИ */}
      <div ref={flashRef} className="screen-flash" />

      <Background />
      
      <div className={`card ${result === 20 ? 'crit-border' : ''}`}>
        <div className="ui-id" style={{ color: cheatActive ? '#ffd700' : '' }}>
          ORACLE {cheatActive && " [So smart, aren't ya?]"}
        </div>
        
        <input 
          className="input-field" 
          placeholder="ВВЕДИТЕ ЗАПРОС..." 
          value={question} 
          onChange={e => setQuestion(e.target.value)} 
        />
        
        <div className="dc-row">
          <span>СЛОЖНОСТЬ (DC)</span>
          <input 
            type="number" 
            className="dc-input" 
            value={dc} 
            onChange={e => setDc(Number(e.target.value))} 
          />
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
            <div className={`result-label ${result === 20 ? 'gold-text' : ''}`}>
              {result}
            </div>
          )}
        </div>

        <button className="btn-roll" onClick={handleRoll} disabled={isRolling}>
          {isRolling ? "АНАЛИЗ..." : "ВЫПОЛНИТЬ"}
        </button>

        <div className={`status-msg ${result === 20 ? 'gold-glow' : ''}`}>
          {status}
        </div>
      </div>
    </div>
  );
}