import React, { useEffect, useRef } from 'react';
import { SkinViewer as SkinView3D, IdleAnimation } from 'skinview3d';

export default function SkinViewer({ username, width = 120, height = 155 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const skinUrl = username
      ? `https://mc-heads.net/skin/${encodeURIComponent(username)}`
      : 'https://mc-heads.net/skin/MHF_Steve';

    const viewer = new SkinView3D({
      canvas: canvasRef.current,
      width,
      height,
      skin: skinUrl
    });

    viewer.fov = 38;
    viewer.zoom = 0.85;
    viewer.animation = new IdleAnimation();
    viewer.controls.enableZoom = false;
    viewer.controls.enablePan = false;

    return () => {
      viewer.dispose();
    };
  }, [username, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'block',
        cursor: 'grab'
      }}
      title="Fais glisser pour tourner ton skin"
    />
  );
}

