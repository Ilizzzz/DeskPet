#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const registryPath = join(root, 'public', 'assets', 'licenses', 'sources.json');
const characterIds = ['cat', 'chipmunk', 'dog', 'hedgehog', 'penguin', 'rabbit', 'tiger', 'turtle'];
const compositedCharacters = ['math_master'];
// V3 蜡笔小新主题：6 张 Giphy 贴纸首帧转透明 PNG，8 件用 Pillow 绘制的道具。
const v3Characters = {
  shin_chan: '6bpAwf94HGbiqEDJrZ',
  pixel_shin: 'nA3bMXem9UFyg',
  shiro: 'key9OQxTnQAh257OT8',
  yellow_shin: 'lMgg7PS9YZlXbtiEa5',
  smile_shin: 'JRUtn0sCuAn0bzfc4C',
  chicken_shin: '4LyF9GvEzPy2KqVOfM',
};
const itemIds = [
  'backpack_school',
  'balloon_red',
  'bell_collar',
  'beret_artist',
  'bouquet_flower',
  'cap_blue',
  'cap_graduate',
  'cape_night',
  'collar_starlight',
  'crown_gold',
  'crystal_ball',
  'flower_crown',
  'glasses_round',
  'goggles_sky',
  'handbag_fashion',
  'hat_top',
  'hat_woman',
  'headphone_music',
  'lantern_star',
  'monocle_moon',
  'party_popper',
  'ribbon_pink',
  'ribbon_reminder',
  'rocket_jet',
  'scarf_red',
  'sunglasses_cool',
  'tie_necktie',
  'umbrella_closed',
  'wand_magic',
  'wing_angel',
];
const v3ItemIds = [
  'action_cape',
  'action_mask',
  'chocobi',
  'crayon_red',
  'defense_badge',
  'green_pepper',
  'shin_brows',
  'shiro_plush',
];
// V3.2 春日部探险专属宝藏：Pillow 绘制的图标，不参与商店与扭蛋。
const v3TreasureIds = [
  'action_card',
  'chocobi_gold',
  'dino_egg',
  'kasukabe_map',
  'pepper_crown',
  'shiro_medal',
];

const targets = [
  ...characterIds.map((id) => ({
    id,
    category: 'character',
    path: `characters/${id}.png`,
    origin: 'generated',
  })),
  ...compositedCharacters.map((id) => ({
    id,
    category: 'character',
    path: `characters/${id}.png`,
    origin: 'user-composited',
  })),
  ...Object.entries(v3Characters).map(([id, giphyId]) => ({
    id,
    category: 'character',
    path: `characters/${id}.png`,
    origin: 'v3-giphy',
    giphyId,
  })),
  ...itemIds.map((id) => ({
    id,
    category: 'outfit',
    path: `items/${id}.png`,
    origin: 'generated',
  })),
  ...v3ItemIds.map((id) => ({
    id,
    category: 'outfit',
    path: `items/${id}.png`,
    origin: 'v3-drawn',
  })),
  ...v3TreasureIds.map((id) => ({
    id,
    category: 'treasure',
    path: `treasures/${id}.png`,
    origin: 'v3-drawn',
  })),
];
const localPaths = new Set(targets.map((target) => `public/assets/${target.path}`));
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
const untouched = registry.assets.filter(
  (asset) =>
    !localPaths.has(asset.local_path) && existsSync(join(root, ...asset.local_path.split('/'))),
);
const updatedAssets = targets.map((target) => {
  const localPath = `public/assets/${target.path}`;
  const fullPath = join(root, ...localPath.split('/'));
  const buffer = readFileSync(fullPath);
  const userComposited = target.origin === 'user-composited';
  const giphy = target.origin === 'v3-giphy';
  const drawn = target.origin === 'v3-drawn';
  const v3 = giphy || drawn;
  return {
    asset_id: target.id,
    category: target.category,
    emoji_name: null,
    local_path: localPath,
    source_url: giphy ? `https://giphy.com/gifs/${target.giphyId}` : null,
    author: giphy
      ? 'Original animation rights holders; Giphy uploader'
      : userComposited
        ? 'DeskPet user and DeskPet contributors using OpenAI ImageGen'
        : drawn
          ? 'DeskPet contributors (Pillow generation script)'
          : 'DeskPet contributors using OpenAI ImageGen',
    license: giphy
      ? 'Fan-use derivative for a local personal project; original Crayon Shin-chan rights remain with their holders'
      : userComposited
        ? 'User-provided head and project-generated body authorized for use in DeskPet'
        : drawn
          ? 'Project-generated asset for local personal use'
          : 'Project-generated asset; see docs/design/ART_GENERATION.md',
    download_date: v3 ? '2026-11-16' : '2026-10-29',
    modifications: giphy
      ? 'First webp frame extracted, transparent canvas preserved, proportionally scaled and centered on a 256x256 RGBA PNG'
      : userComposited
        ? 'Original head extracted without generative edits, composited onto a generated seated body, and proportionally fitted onto a 256x256 RGBA canvas'
        : drawn
          ? 'Drawn with Pillow using 4x supersampling and a dark outline, then exported as a 256x256 RGBA PNG'
          : target.category === 'character'
            ? 'Generated on a transparent canvas and resized to a 256x256 RGBA PNG'
            : 'Generated as a transparent sprite sheet, split by grid, proportionally fitted and exported as a 256x256 RGBA PNG',
    attribution: giphy
      ? 'Crayon Shin-chan characters belong to their original rights holders; this local personal project stores a single extracted frame for a non-commercial desktop pet.'
      : userComposited
        ? 'Original head provided by the DeskPet user; body generated for DeskPet with OpenAI ImageGen'
        : drawn
          ? 'Drawn for DeskPet Version 3 as a Crayon Shin-chan inspired prop'
          : 'Generated specifically for DeskPet Version 2 with OpenAI ImageGen',
    generation_prompt_group: giphy
      ? 'v3-giphy-sticker'
      : userComposited
        ? 'v2-math-master-body'
        : drawn
          ? 'v3-shinchan-drawn-prop'
          : target.category === 'character'
            ? 'v2-anime-character'
            : 'v2-anime-outfit',
    sha256: createHash('sha256').update(buffer).digest('hex'),
    bytes: statSync(fullPath).size,
    scene_backdrop_for: null,
  };
});

const next = {
  ...registry,
  source:
    'Mixed sources: Microsoft Fluent Emoji, project-generated Version 2 art, a user-provided portrait, Giphy sticker frames and Pillow-drawn Version 3 props',
  repository: 'https://github.com/microsoft/fluentui-emoji',
  license: 'Per-asset metadata; Fluent Emoji assets remain MIT licensed',
  author: 'Microsoft Corporation, DeskPet contributors, Giphy uploaders, and the DeskPet user',
  download_date: '2026-11-16',
  attribution: 'See each asset entry and docs/design/ASSET_GUIDE.md',
  assets: [...untouched, ...updatedAssets].sort((left, right) =>
    left.local_path.localeCompare(right.local_path),
  ),
};

writeFileSync(registryPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
console.log(`Updated ${updatedAssets.length} Version 2/3 art records in ${registryPath}`);
