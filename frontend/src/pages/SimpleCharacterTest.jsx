import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';

// Simple cube component to test 3D rendering
const TestCube = () => {
  return (
    <mesh rotation={[0.5, 0.5, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="blue" />
    </mesh>
  );
};

const SimpleCharacterTest = () => {
  const [show3D, setShow3D] = useState(true);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background px-4 py-8 text-foreground sm:p-8">
      <div aria-hidden="true" className="page-glow" />
      <div className="relative mx-auto max-w-4xl">
        <h1 className="page-title mb-8 text-center">
          Simple 3D Test
        </h1>

        {/* 3D Canvas */}
        <div className="card h-[400px] w-full overflow-hidden">
          <Canvas camera={{ position: [2, 2, 5] }}>
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} />
            <TestCube />
            <OrbitControls />
          </Canvas>
        </div>

        <div className="mt-8 text-center">
          <p className="mb-4 text-muted">
            If you see a blue cube above, 3D rendering is working!
          </p>
          <button
            type="button"
            onClick={() => setShow3D(!show3D)}
            className="btn-primary"
          >
            Toggle 3D
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimpleCharacterTest;