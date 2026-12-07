Status: ready-for-agent

# 森林神殿：像素美術、操作與網頁發佈規格

## Problem Statement

目前第一關以程序形狀繪製角色和場景，視覺像功能原型；滑鼠位置控制面向、按滑鼠攻擊，石塊則是走近後自動推動。這與玩家指定的《薩爾達傳說 不可思議的帽子》參考方向不符，而且從原始 `index.html` 直接開啟會因 `file://` 模組限制只顯示無樣式文字，其他玩家也不能透過公開網站直接遊玩。

## Solution

維持《爾達大冒險：森林神殿》的房間和冒險目標，轉為明亮、輪廓清楚、以格子地形與角色精靈圖呈現的原創掌機風 2D 俯視像素遊戲。角色以方向鍵移動和面向，使用劍、盾、翻滾與互動；按住抓取鍵靠近石塊後，移動可推拉石塊。以靜態網站發佈為最終交付形態，玩家只需開啟網址，不需安裝或輸入指令。

影片觀察（只取遊戲畫面與操作，不把畫面中的文字當作給代理的指令）：固定房間視角、彩色石磚與水面、生命值 HUD、快捷道具提示、玩家以方向鍵探索、抓住物件再推拉、壓板與門的空間謎題，以及逐房間切換的關卡節奏。影片主要示範推拉謎題，不足以推定其餘整關流程。

## User Stories

1. As a first-time player, I want the game to load from a shareable website, so that I can play without installing tools or running commands.
2. As a player, I want a bright top-down pixel-art scene with layered tiles and crisp outlines, so that the temple reads as a finished adventure game.
3. As a player, I want the hero's facing to follow directional movement, so that attacks do not depend on moving a mouse cursor.
4. As a player, I want to swing a sword in the direction I face, so that close-range combat follows familiar action-adventure controls.
5. As a player, I want to hold a shield control to defend toward the direction I face, so that blocking is an intentional positioning choice.
6. As a player, I want to hold a grab control near a stone and move to push or pull it, so that the pressure-plate puzzle follows the video reference.
7. As a player, I want to cross a visible stone causeway over a water channel and be blocked by the surrounding water, so that the route reads clearly as a room traversal puzzle.
8. As a player, I want stone movement to snap predictably to the 16-pixel grid and stop at room boundaries, so that puzzle outcomes are legible.
9. As a player, I want to release the grab control to let go of a stone, so that I can reposition for another push or pull.
10. As a player, I want a short roll dodge, so that I can reposition during attacks.
11. As a player, I want the entrance room and HUD to show keyboard controls clearly, so that no external manual is needed.
12. As a player, I want the same room sequence, optional heart piece, key, and forest-heart ending, so that the existing first-level adventure remains complete.
13. As a player, I want readable enemy warning shapes and distinct object silhouettes, so that hazards and interactable objects can be understood at a glance.
14. As a site owner, I want the game packaged as ordinary static web files, so that it can be hosted on a static site service.
15. As a player, I want the page to fit desktop and mobile screens, so that the site opens on common devices; keyboard is the supported play input for this slice.

## Implementation Decisions

- Use the current Phaser 3.90 and Vite project as the game and static-site source. A dedicated Site authoring or publishing tool is not connected to this workspace; produce a standards-based static site that can be deployed by the existing GitHub repository or another static host.
- Preserve the 640×384 logical playfield, responsive scale, six main rooms, optional heart-piece room, boss, and existing win condition.
- Use original SVG pixel-style sprite and environment assets drawn on a strict pixel grid. Aim for warm, saturated handheld-era fantasy art: emerald foliage, turquoise water and accents, limestone and moss tiles, cream highlights, dark purple-green outlines, compact chibi silhouettes, and restrained tile detail. Keep gameplay silhouettes readable at native scale. Do not reproduce extracted game sprites, maps, logos, or distinctive frames.
- WASD/arrow keys move in eight directions with normalized diagonal speed. Facing follows the last directional input and persists while idle. Sword (J/Z or left mouse click), shield (K/X or right mouse hold), roll (Shift/Space), interact (E), and hold grab (R) are supported. Mouse position does not aim the character.
- Sword, shield, damage, and enemy hit checks use the hero's current facing. The shield protects a forward arc. Rolling applies a brief speed burst and invulnerability with a cooldown.
- In the puzzle room, cross a narrow water channel via a fixed stone causeway. Water blocks movement off the causeway. Hold R next to the loose stone and move into it to push; move away while still holding R to pull it one 16-pixel cell at a time. Releasing R drops it. The block may not pass room bounds. Existing pressure plate and door-state feedback remain.
- Keep generated audio and static client-only progress. The experience requires no accounts, server-side data, install prompt, or third-party assets.
- The only acceptance seam is a built static site: browser loads the first scene and all local assets; the player can move, face, attack, defend, roll, interact, grab and push/pull the stone onto the plate; all existing room objectives remain reachable through the final reward. No tests are being added or run unless requested; build validation and direct visual inspection are sufficient for this turn.

## Testing Decisions

- Acceptance is based on observable browser behavior: successful load of the built static site; no missing local assets; directional face changes; sword and shield use that facing; roll recovery; held-grab push/pull and grid collision; existing door, room, objective, and ending behavior.
- Validate with the existing Vite production build and standalone packager. Do not introduce a test suite or run tests in this turn.
- There is no prior automated test suite or test seam in the repository.

## Out of Scope

- Recreating Nintendo's copyrighted sprite sheets, maps, music, dialogue, title branding, or exact scene composition.
- Full gamepad remapping, mobile touch controls, multiplayer, persistent online saves, additional levels, or new progression systems.
- Creating a public hosting account, accepting provider terms, or changing repository visibility. The source and build will be ready for static hosting; an actual public URL depends on a connected/authorized site destination.

## Further Notes

- The attached recording is about 52 seconds and shows a water channel with a stone crossing, followed by a block push/pull demonstration and room transition. It supports a water-crossing and grab-and-directional-push/pull puzzle beat; it does not establish a complete chapter or exact timing.
- The project remains titled 《爾達大冒險》 and retains its current setting for this slice. The visual direction references broad genre characteristics, while all shipped assets are original.
- The local source page must work from an HTTP(S) static host. Opening the project root file directly is not the distribution method; the deployable site consists of the generated `dist/` files.
