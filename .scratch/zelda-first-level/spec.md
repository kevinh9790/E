Status: ready-for-agent

# 《爾達大冒險》第一關：森林神殿

## Problem Statement

開發團隊需要一份可據以製作的第一關規格，明確描述玩家目標、鍵鼠操作、戰鬥、謎題、關卡流程、角色與怪物表現、美術素材、音效及驗收條件。目前已確認遊戲方向與關卡骨架，但若缺少一致規格，團隊容易對房間流程、敵人行為、頭目攻擊窗口和素材需求做出不同假設。

## Solution

製作一款 PC 鍵盤滑鼠操作的 2D 固定俯視角動作冒險遊戲，暫定名稱《爾達大冒險》。第一關為約 15–20 分鐘的教學型森林神殿：林克依序學習基本操作、劍盾戰鬥與推石謎題，取得頭目鑰匙，擊敗森林守護者並取回森林之心。關卡包含六個主線房間和一個可選寶箱房。

美術採明亮童話像素風，以 16×16 像素作為地圖格線；林克和需朝向攻擊的敵人需製作八方向素材。音樂以輕快、略帶神祕感的森林主題為基礎，重要戰鬥、機關和獎勵均有明確聲音回饋。完整設計基準見同 repo 的第一關 GDD。

## User Stories

1. As a player, I want to move Link with WASD or the arrow keys, so that I can navigate the temple with familiar directional controls.
2. As a player, I want Link to face the last direction I moved, so that sword and shield actions follow the game movement controls.
3. As a player, I want to swing the sword with J or Z, so that I can defeat enemies and attack exposed boss weak points.
4. As a player, I want to hold K or X to raise the shield, so that I can defend against attacks from the direction Link faces.
5. As a new player, I want the entrance room to introduce movement, facing, sword, shield, and interaction, so that I can learn controls before facing danger.
6. As a player, I want enemy attacks to have visible windups, so that I can read and respond to them rather than take unavoidable damage.
7. As a player, I want bats to telegraph and dive at me, so that I can practice moving out of an attack line and counterattacking.
8. As a player, I want Deku Baba to telegraph a forward vine strike, so that I can learn to avoid a directional attack and punish its recovery.
9. As a player, I want Stalfos to approach and telegraph a sword swing, so that I can practice facing an attacker, blocking, and counterattacking.
10. As a player, I want to push a stone onto a pressure plate, so that I can solve an environmental puzzle and open the route forward.
11. As a player, I want the puzzle to communicate the plate and door states with visible and audible feedback, so that I understand when the mechanism has activated.
12. As a player, I want to recover a mispositioned stone by leaving and re-entering the room, so that a puzzle mistake does not permanently block progress.
13. As an explorer, I want an optional treasure room branching from the puzzle hall, so that I can choose whether to explore for an additional reward.
14. As an explorer, I want the treasure chest to contain a Heart Piece that increases maximum health by one heart, so that exploration provides a lasting combat benefit.
15. As a player, I want to earn a boss key after defeating the Stalfos guarding the key room, so that the key has a clear purpose in the level progression.
16. As a player, I want the Forest Guardian to expose its core after attacks, so that I can learn its patterns and attack during readable openings.
17. As a player, I want the boss to add falling rocks in its second phase, so that the final fight grows more challenging while reusing a readable attack rhythm.
18. As a player, I want to begin with three hearts and lose one heart when hit, so that I can understand my remaining health at a glance.
19. As a player, I want temporary invulnerability and slight knockback after taking damage, so that hits feel clear and repeated collision does not drain health instantly.
20. As a player, I want to restart at the temple entrance after defeat, so that I have a predictable recovery point.
21. As a player, I want the Forest Heart to be the level's final objective and reward, so that the temple exploration culminates in a clear outcome.
22. As a player, I want exploration, battle, mechanism, and reward sounds to be distinct, so that I can understand important game events through audio feedback.
23. As an art team member, I want consistent tile, character, enemy, and mechanism specifications, so that assets share one readable pixel-art style.
24. As a development team member, I want the room sequence and completion conditions documented, so that level, gameplay, art, and audio work can be coordinated against the same target.

## Implementation Decisions

- Target platform is PC with keyboard and mouse. Controller support is out of scope for this level.
- The camera is fixed top-down. WASD and arrow keys move in eight directions, with facing following the last direction. J/Z attacks, K/X holds the shield, Shift/Space rolls, E interacts, and R held near a stone enables directional push/pull. Mouse buttons are optional attack/shield alternatives; pointer movement does not aim.
- Facing and combat sprites for Link and relevant enemies use eight directions. The world uses a 16×16 pixel tile grid. Link's prototype footprint is 24×28 pixels. The web build uses Phaser 3.90 with a 640×384 logical resolution and 40×24 tile rooms; the canvas scales to fit the browser while retaining pixel rendering.
- Link starts with three hearts. Each hit removes one heart and causes 1.25 seconds of invulnerability and slight knockback. Zero hearts returns Link to the temple entrance and resets the level. The optional Heart Piece is lost on death and can be collected again. Sword hits deal one damage.
- General enemies have two health points and deal one heart of damage. Bat dives, Deku Baba vine strikes, and Stalfos sword swings each have a clear windup and recovery window.
- Main level progression consists of six rooms: safe entrance tutorial, bat encounter, pressure-plate puzzle, Deku Baba encounter, key room guarded by Stalfos, and Forest Guardian boss room. A Heart Piece treasure room branches off the puzzle room.
- The puzzle uses a water channel with a fixed stone crossing and one loose stone. Water blocks movement outside the crossing. Holding R beside the stone enables one-cell push and pull movement. Pressing the plate opens the door; moving the stone off the plate closes it. Leaving and re-entering resets the stone, plate, and door to their initial states.
- The optional Heart Piece increases maximum health by one heart. The level reward is the Forest Heart, recovered after defeating the boss.
- Forest Guardian has six health points and two phases. Phase one uses a telegraphed root sweep. Phase two retains the sweep and adds falling rocks with visible landing warnings. The core is vulnerable briefly after each attack. Its arena must keep the boss, core, warnings, and safe spaces visible.
- Art direction is original, bright handheld-era fairy-tale pixel art. Required content includes a readable four-facing player sprite with walking frames; temple tiles, walls, roots, doors, stone, plate, key, chests and Heart Piece; bat, plant, skeleton and Forest Guardian visuals; and clear visual states for the pressure plate, door, boss core, and Forest Heart. Do not copy original game sprites, maps, music, logos, or distinctive frames.
- The static website is the distribution target so other players can open a URL without installing tools or running commands. Keep the Vite build as static files; enable GitHub Pages deployment with a workflow. Publishing requires a configured Pages destination and repository access.
- Audio includes a looping light, mysterious forest exploration theme; more driving combat and boss music; ambient forest/temple sounds; and distinct cues for sword, shield, damage, stone movement, plate activation, door opening, chest, key, Heart Piece, exposed boss core, boss defeat, and Forest Heart acquisition.
- HUD displays current and maximum hearts; the boss encounter displays the Forest Guardian's name and health. Short text/icon prompts teach controls and communicate key pickups and level completion.
- Prototype tuning values: Link moves at 112 logical pixels per second; sword swings have a 190 ms cooldown and 43-pixel hit range; shield coverage is a 1.2-radian forward cone; enemy attacks cause 1.25 seconds of invulnerability. Enemy cadence and boss timing are initial playable values and may be tuned while preserving the stated behavior and level length.
- The first playable implementation uses Phaser 3.90, 640×384 logical resolution, 40×24 rooms on a 16×16 tile grid, and a responsive browser canvas. Death resets the level and does not preserve the optional Heart Piece.

## Testing Decisions

- A good test exercises player-visible behavior through the game input and observes world state and feedback. It should not depend on private implementation details or require a particular internal module layout.
- Use one end-to-end playable-level seam: start at the temple entrance, complete the required rooms, optionally collect the Heart Piece, defeat the boss, and acquire the Forest Heart.
- Validate keyboard movement-facing, sword and shield direction, health loss and recovery point; enemy telegraphs and damage; water crossing collision; held-grab push/pull, pressure-plate activation, door state and room-reset behavior; optional reward and maximum-heart update; key-gated progression; both boss phases and exposed-core damage; and level completion/audio-visual feedback.
- Prior art: no existing game code or test suite is present in the repo. These checks define the first playable slice's acceptance criteria.
- No tests are being run as part of writing this design specification.

## Out of Scope

- Gamepad support, multiplayer, a complete Hyrule overworld, additional dungeons, and later levels.
- Additional weapons, ranged tools, a complex inventory, or optional areas beyond the single Heart Piece branch.
- Resolving continuity across other Zelda titles or expanding the broader series timeline.
- Final engine selection, exact logical resolution, final animation frame counts, and final combat timing values.

## Further Notes

- The current project basis uses Hyrule and Link; the setting and cast may be replaced later as the game becomes original.
- The detailed production reference is `GDD_爾達大冒險_第一關.md` at the repository root.
- Keep the room-to-room route legible and avoid softlocks. Decorative roots, walls, and floor markings must not look like pushable stones, plates, or traversable paths.
- Preserve a cheerful fairy-tale palette while keeping enemies, danger telegraphs, interaction targets, and boss openings readable against the forest temple background.
