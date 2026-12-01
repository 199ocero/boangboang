// Image-based lighting + a film post stack (bloom, AgX, grade, vignette). No AO or depth of field:
// both leave a ragged dark fringe around the flat stick figures' silhouettes.
// Built synchronously with `postprocessing` (not the React wrapper): Remotion renders each frame exactly once,
// and the wrapper's async setup leaves the first frame of every canvas black.
import {useFrame, useThree} from '@react-three/fiber';
import {
	BloomEffect, BrightnessContrastEffect, EffectComposer,
	EffectPass, HueSaturationEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing';
import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {HalfFloatType, PMREMGenerator, Vector2, type Texture, type WebGLRenderer} from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

let envMap: Texture | null = null;
const roomEnv = (gl: WebGLRenderer) => (envMap ??= new PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture);

/** Soft studio reflections/fill on every material, like an HDRI in Blender. */
export const EnvLight: React.FC<{intensity: number}> = ({intensity}) => {
	const {gl, scene} = useThree();
	useLayoutEffect(() => {
		scene.environment = roomEnv(gl);
		scene.environmentIntensity = intensity;
	}, [gl, scene, intensity]);
	return null;
};

const W = 1920;
const H = 1080;

export const Cinematic: React.FC = () => {
	const {gl, scene, camera} = useThree();
	const fx = useMemo(() => {
		const composer = new EffectComposer(gl, {frameBufferType: HalfFloatType, multisampling: 4}); // 4x MSAA: clean geometry edges that don't crawl as the camera moves
		composer.addPass(new RenderPass(scene, camera));
		composer.addPass(
			new EffectPass(
				camera,
				new BloomEffect({mipmapBlur: true, luminanceThreshold: 1.15, luminanceSmoothing: 0.1, intensity: 0.7}),
				new ToneMappingEffect({mode: ToneMappingMode.AGX}),
				new HueSaturationEffect({saturation: 0.22}),
				new BrightnessContrastEffect({brightness: 0, contrast: 0.12}),
				new VignetteEffect({offset: 0.3, darkness: 0.4}),
			),
		);
		composer.setSize(W, H); // EffectComposer scales by the renderer's pixel ratio (supersampling)
		return {composer};
	}, [gl, scene, camera]);
	useEffect(() => () => fx.composer.dispose(), [fx]);

	useFrame((_, delta) => {
		// keep buffers matched to the drawing buffer (dpr supersampling, late canvas resize)
		const buf = gl.getDrawingBufferSize(new Vector2());
		if (buf.x !== fx.composer.inputBuffer.width || buf.y !== fx.composer.inputBuffer.height) fx.composer.setSize(W, H, false);
		fx.composer.render(delta);
	}, 1); // priority 1: replaces R3F's default render
	return null;
};
