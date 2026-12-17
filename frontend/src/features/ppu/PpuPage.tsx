import React, { useState } from 'react';
import { Alert, Container, Form } from 'react-bootstrap';
import ButtonLink from '../ButtonLink';
import { hasWebGPU } from '../zgal/ZgalFrame';
import PpuGame, { Game } from './PpuGame';
import { storeAllowFlashing, storedAllowFlashing } from './flashingChoice';
// The consoles and their games, which ./build-ppu builds into the backend's assets and the
// end-to-end tests check, from this list too
import GAMES_BY_CONSOLE from './games.json';

export const GITHUB_URL = 'https://github.com/zoey-youssef/vk_ppu';

interface Console {
	console: string,
	// Its picture, in pixels
	width: number,
	height: number,
	games: Game[],
}

// Typed here, so that the type check refuses a list that misses a field
export const CONSOLES: Console[] = GAMES_BY_CONSOLE;

function PpuPage() {
	const [allowFlashing, setAllowFlashing] = useState(storedAllowFlashing);
	const chooseFlashing = (event: React.ChangeEvent<HTMLInputElement>) => {
		setAllowFlashing(event.target.checked);
		storeAllowFlashing(event.target.checked);
	};

	return (
		<Container className="ppu-page">
			<div className="ppu-intro">
				<h2>Vulkan Retro PPU</h2>
				<p>
					The NES draws its frames with a picture processing unit (PPU), which composes the screen
					from 8 x 8 pixel tiles, palettes and sprites held in its own memory. The Super Nintendo,
					the Genesis and the PC Engine have video chips that work in a similar way, with more
					colors and sprites. This project reimplements all four as compute shaders, rendering
					memory dumped from an emulator into an image every frame.
					The games are written in ZGAL, a language I made for declaring shaders, render graphs and
					apps, which compiles them to Vulkan and, for this page, to WebGPU.
				</p>
				<ButtonLink variant="primary" href={GITHUB_URL} className="mb-4">View on GitHub</ButtonLink>
				{hasWebGPU() ? (
					<div className="mb-4">
						<Form.Check
							type="switch"
							id="allow-flashing"
							role="switch"
							label="Show scenes with rapid flashing"
							aria-describedby="allow-flashing-note"
							checked={allowFlashing}
							onChange={chooseFlashing}
						/>
						<Form.Text id="allow-flashing-note">
							Rapid flashing can affect people who are sensitive to flashing light.
						</Form.Text>
					</div>
				) : (
					<Alert variant="warning">
						These games need a browser that supports WebGPU, so below is a frame from each.
					</Alert>
				)}
			</div>
			{CONSOLES.map(({ console: name, width, height, games }) => (
				<section key={name} aria-label={name}>
					<h3 className="text-md-center">{name}</h3>
					{/* As many as fit side by side at twice their size, so none drops to a smaller scale,
					    with each row centred */}
					<div className="d-flex flex-wrap justify-content-center column-gap-3">
						{games.map(game => (
							<PpuGame key={game.id} game={game} width={width} height={height} allowFlashing={allowFlashing} />
						))}
					</div>
				</section>
			))}
		</Container>
	);
}

export default PpuPage;
