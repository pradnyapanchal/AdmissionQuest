'use client';

import React from 'react';

/**
 * Ultra-Clear High-Resolution Background for Listing Pages
 * Zero GPU / WebGL overhead, 120+ FPS lag-free performance.
 * Renders the realistic 4K cyber technology hexagon network with crystal clarity.
 */
export default function ThreeCanvas() {
  return (
    <div
      id="listing-bg"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        backgroundImage: `url('/images/listing-bg.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}
