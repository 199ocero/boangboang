import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Card} from '../schema';

const SANS = '"Helvetica Neue", Arial, sans-serif';
const INK = '#2a2420';

export const CardView: React.FC<{card: Card}> = ({card}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const pop = spring({frame: f, fps, config: {damping: 14}});
	if (card.style === 'note')
		return (
			<AbsoluteFill style={{background: '#b08a5a', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{width: 820, background: '#fbf8f0', transform: `rotate(-1.5deg) scale(${0.8 + 0.2 * pop})`, boxShadow: '0 12px 30px rgba(0,0,0,.35)', fontFamily: SANS, color: INK}}>
					<div style={{background: '#2f7f78', color: '#fff', padding: '18px 36px', font: `800 40px ${SANS}`, letterSpacing: 3}}>{card.kicker.toUpperCase()}</div>
					<div style={{padding: '40px 48px 56px', font: `800 72px ${SANS}`}}>{card.heading}</div>
					{card.body && <div style={{padding: '0 48px 32px', font: `400 26px ${SANS}`, color: '#6b625a'}}>{card.body}</div>}
				</div>
			</AbsoluteFill>
		);
	return (
		<AbsoluteFill style={{background: '#f6ebd0', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, color: INK, textAlign: 'center', paddingBottom: 140}}>
			<div style={{transform: `scale(${0.85 + 0.15 * pop})`, opacity: pop}}>
				<div style={{font: `700 34px ${SANS}`, letterSpacing: 8, color: '#8a7f70'}}>{card.kicker.toUpperCase()}</div>
				<div style={{font: `900 ${card.style === 'stat' ? 180 : 110}px ${SANS}`, margin: '10px 0'}}>{card.heading}</div>
				{card.body && <div style={{font: `500 36px ${SANS}`, color: '#6b625a', maxWidth: 1200}}>{card.body}</div>}
			</div>
		</AbsoluteFill>
	);
};

export const ChapterCard: React.FC<{n: number; title: string}> = ({n, title}) => <CardView card={{style: 'title', kicker: `Chapter ${n}`, heading: title, body: ''}} />;
