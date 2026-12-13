import React from 'react';
import ZgalFrame, { hasWebGPU } from '../zgal/ZgalFrame';

export interface Game {
	// Its name in the PPU's build, and its directory in the backend's assets
	id: string,
	title: string,
	// Whether it flashes faster than is safe for people sensitive to flashing light (WCAG 2.3.1 allows
	// 3 flashes a second over a large area); it then runs only once the visitor turns flashing on
	flashes: boolean,
}

export const gamePage = (id: string) => `/assets/ppu/${id}/${id}.zgal.html`;
export const gameScreenshot = (id: string) => `/assets/ppu/${id}/screenshot.png`;

interface Props {
	game: Game,
	// Its console's picture, in pixels
	width: number,
	height: number,
	// Whether the visitor lets games that flash run
	allowFlashing: boolean,
}

// A game in a frame of its page, or a still of it in browsers without WebGPU and while it's hidden
// for its flashing
function PpuGame({ game, width, height, allowFlashing }: Props) {
	const webGPU = hasWebGPU();
	const hidden = game.flashes && !allowFlashing;
	// The frame holds the picture at twice its size, and the game picks the largest whole scale
	// that fits, so its pixels stay square on narrow screens too (but for a screen narrower than the
	// picture, which shrinks it)
	const maxWidth = 2 * width;
	const style: React.CSSProperties = {
		display: 'block',
		width: '100%',
		aspectRatio: `${width} / ${height}`,
		border: 0,
		background: '#000',
	};
	return (
		<div className="mb-4" style={{ width: '100%', maxWidth }}>
			<h4>{game.title}</h4>
			{webGPU && !hidden
				? <ZgalFrame src={gamePage(game.id)} title={game.title} style={style} scaling="whole-multiples" pictureWidth={width} />
				: <img src={gameScreenshot(game.id)} alt={game.title} className="rounded-3" style={{ ...style, imageRendering: 'pixelated' }} />}
			{webGPU && hidden && <p className="text-muted mt-2 mb-0">Hidden: flashes rapidly</p>}
		</div>
	);
}

export default PpuGame;
