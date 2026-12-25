begin;

create function public.rostack_prepare(entry jsonb, manifest jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  draft public.resources := jsonb_populate_record(null::public.resources, entry);
begin
  perform 1 from public.creators where id = draft.creator_id and not is_demo for update;
  if not found then raise exception 'Developer profile required'; end if;
  if (select count(*) from public.resources where creator_id = draft.creator_id and status = 'draft'
    and created_at > now() - interval '1 day') >= 10 then raise exception 'Draft limit reached'; end if;
  insert into public.resources (id,slug,creator_id,title,description,category,type,difficulty,tags,prompt,credits,ownership_confirmed)
  values (draft.id,draft.slug,draft.creator_id,draft.title,draft.description,draft.category,draft.type,draft.difficulty,
    draft.tags,nullif(draft.prompt,''),nullif(draft.credits,''),true);
  insert into public.resource_files (id,resource_id,kind,position,original_name,object_path,mime_type,byte_size)
  select id,draft.id,kind,position,original_name,object_path,mime_type,byte_size
  from jsonb_populate_recordset(null::public.resource_files, manifest)
  where object_path like draft.creator_id::text || '/' || draft.id::text || '/' || id::text || '.%';
  if not found or not exists (select from public.resource_files where resource_id = draft.id and kind = 'images') then
    raise exception 'At least one preview image is required';
  end if;
end;
$$;
revoke all on function public.rostack_prepare(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.rostack_prepare(jsonb,jsonb) to service_role;

-- Demo entries are independent of Auth users. Original presentation and metrics are preserved.
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000001','pixelrift','PixelRift','I design game interfaces with an emphasis on readable layouts and tactile feedback. Currently building inventory systems and HUDs.','UI Designer','/avatars/pixelrift.webp',true,true,2840,84);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000002','mapleforge','MapleForge','An environment artist making modular villages, harbors, and places that feel lived in.','Environment Artist','/avatars/mapleforge.webp',true,true,1920,58);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000003','novaflux','NovaFlux','I build combat effects and share breakdowns of timing, shape language, and particle budgets.','VFX Artist','/avatars/novaflux.webp',true,true,3180,109);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000004','keyframekai','KeyframeKai','Character animator working on snappy combat and readable movement for stylized games.','Animator','/avatars/keyframekai.webp',false,true,936,64);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000005','luabyte','Luabyte','I document practical patterns for game systems, interface code, and tools in Studio.','Scripter','/avatars/luabyte.webp',true,true,1570,42);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000006','framefoundry','FrameFoundry','I make key art and thumbnails for games, with a focus on composition and posing.','GFX Artist','/avatars/framefoundry.webp',false,true,861,75);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000007','terrastudio','TerraStudio','I sketch levels in graybox first, then turn the ones that play well into colorful worlds.','Game Designer','/avatars/terrastudio.webp',false,true,722,31);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000008','meshpilot','MeshPilot','I model modular low-poly props and build sets that work at different scales.','3D Artist','/avatars/meshpilot.webp',true,true,1450,123);
insert into public.creators (id,username,name,bio,discipline,avatar,verified,is_demo,followers,following) values ('00000000-0000-4000-8000-000000000009','soundgrove','SoundGrove','I design interface and environment sound cues, and write about making rooms feel distinct.','Sound Designer','/avatars/soundgrove.webp',false,true,508,47);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000001','rpg-inventory-ui-kit','RPG Inventory UI Kit','A dark inventory layout for loot-driven games, with a character panel, a rarity system, and a modular item grid. The panels are designed to reflow cleanly for controller and touch.','ui-design','Template','Intermediate','Use the attached preview as a reference for implementing RPG Inventory UI Kit in a Roblox Studio project.

1. Build the item grid and equipment slots as separate reusable components.

2. Use mock item data to demonstrate rarity, equipped state, and empty slots.

3. Add visible focus for keyboard and controller navigation and verify a narrow layout.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-24T00:00:00.000Z','2026-12-24T00:00:00.000Z',348,482,12418,true,'/previews/rpg-inventory-ui-kit.webp','inventory-tokens.json',array['Inventory','HUD','RPG']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000002','sunhaven-harbor','Sunhaven Harbor','A coastal medieval harbor with layered rooftops, dockside stalls, and a readable waterfront route. A bright landmark leads players from the dock to town.','builder','Showcase','Intermediate','Use the attached preview as a reference for implementing Sunhaven Harbor in a Roblox Studio project.

1. Block out a walkable shoreline and establish the main path to the market.

2. Create modular timber facades and place landmark roofs at different heights.

3. Use golden daylight and mist to separate the waterfront from the upper town.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-23T00:00:00.000Z','2026-12-23T00:00:00.000Z',286,361,10710,true,'/previews/sunhaven-harbor.webp','harbor-blockout.csv',array['Environment','Map','Medieval']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000003','arc-slash-vfx','Arc Slash VFX','A three-stage melee slash reference with tight anticipation, an icy-blue cut, and a clean spark decay. The bright edge reads from a distance while the center stays open for the rig.','vfx-artist','Reference','Advanced','Use the attached preview as a reference for implementing Arc Slash VFX in a Roblox Studio project.

1. Separate the anticipation sparks, attack trail, and fade into independent emitters.

2. Time the brightest trail to the hit window and let the sparks outlive the strike.

3. Measure the effect with several simultaneous attacks before increasing emission.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-22T00:00:00.000Z','2026-12-22T00:00:00.000Z',512,638,18360,true,'/previews/arc-slash-vfx.webp',null,array['Particles','Combat','Trails']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000004','crimson-combat-animations','Crimson Combat Animations','A reference for a short three-hit combo with strong silhouettes. The poses emphasize weight transfer, strike timing, and the settle after the final hit.','animator','Showcase','Advanced','Use the attached preview as a reference for implementing Crimson Combat Animations in a Roblox Studio project.

1. Block the anticipation, contact, and recovery poses before adding in-betweens.

2. Use animation markers to align the effects with the contact pose.

3. Preview transitions between attacks at different playback speeds.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-21T00:00:00.000Z','2026-12-21T00:00:00.000Z',231,289,7980,true,'/previews/crimson-combat-animations.webp',null,array['Combat','R15','Keyframes']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000005','luau-data-patterns','Luau Data Patterns','A walkthrough of typed shapes for session state and a small persistence boundary. It focuses on defaults, schema changes, and handling unsuccessful saves.','scripting','Tutorial','Intermediate','Use the attached preview as a reference for implementing Luau Data Patterns in a Roblox Studio project.

1. Describe the sample data model with explicit optional fields and defaults.

2. Sketch a storage adapter that reports success or failure to its caller.

3. Show how an older record is converted into the current shape.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-20T00:00:00.000Z','2026-12-20T00:00:00.000Z',195,417,7520,true,'/previews/luau-data-patterns.webp',null,array['Luau','Data','Architecture']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000006','temple-runner-key-art','Temple Runner Key Art','Thumbnail art for a fast platformer. Warm edges and a clear direction of motion keep the character readable when the art scales down.','gfx-artist','Showcase','Beginner',null,true,'published','2026-12-19T00:00:00.000Z','2026-12-19T00:00:00.000Z',177,171,9200,true,'/previews/temple-runner-key-art.webp',null,array['Thumbnail','Key Art','Composition']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000007','verdant-isles-blockout','Verdant Isles Blockout','A small island level with a primary objective loop, two shortcuts, and optional ruins to explore. Each route opens a different view of the central landmark.','game-designer','Reference','Beginner','Use the attached preview as a reference for implementing Verdant Isles Blockout in a Roblox Studio project.

1. Identify a main route, a shortcut, and an optional detour.

2. Place a landmark at the intersection of the routes.

3. Time a first-time walkthrough and mark any confusing dead ends.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-18T00:00:00.000Z','2026-12-18T00:00:00.000Z',146,221,6100,true,'/previews/verdant-isles-blockout.webp',null,array['Level Design','Blockout','Navigation']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000008','outpost-prop-pack','Outpost Prop Pack','An industrial prop study with cargo crates, canisters, and a maintenance bot. Shared proportions and repeated surfaces make the set easy to arrange in small sci-fi rooms.','3d-models','Asset pack','Intermediate',null,true,'published','2026-12-17T00:00:00.000Z','2026-12-17T00:00:00.000Z',356,493,13900,true,'/previews/outpost-prop-pack.webp',null,array['Props','Low Poly','Sci-Fi']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000005','tower-defense-framework','Tower Defense Framework','An architectural overview of tower placement, enemy waves, targeting, and shared match state. Includes a compact test map concept for checking path intersections.','game-systems','Reference','Advanced','Use the attached preview as a reference for implementing Tower Defense Framework in a Roblox Studio project.

1. Represent the route and wave definitions as plain data.

2. Validate placement within build zones and let the simulation own wave progress.

3. Test targeting at corners where path segments overlap.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-16T00:00:00.000Z','2026-12-16T00:00:00.000Z',436,710,16900,true,'/previews/tower-defense-framework.webp',null,array['Tower Defense','Waves','Systems']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000009','ui-audio-cue-sheet','UI Audio Cue Sheet','A cue sheet for menu feedback covering confirms, dismissals, errors, and rewards. It includes suggestions for duration, volume priority, and avoiding fatigue in repeated actions.','audio','Reference','Beginner',null,true,'published','2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z',109,182,3400,true,'/previews/ui-audio-cue-sheet.webp','interface-cues.csv',array['Audio','UI Feedback','Cue Sheet']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000005','npc-dialogue-prompt','NPC Dialogue Builder Prompt','An implementation prompt for an accessible branching conversation interface. The sample interaction sketches out NPC dialogue, reply choices, and an explicit exit.','ai-prompts','Prompt','Beginner','Use the attached preview as a reference for implementing NPC Dialogue Builder Prompt in a Roblox Studio project.

1. Model the conversation as nodes with reply options and explicit destinations.

2. Implement an input-agnostic dialogue panel with readable line lengths.

3. Use a short sample conversation to test branching, cancellation, and invalid destinations.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-14T00:00:00.000Z','2026-12-14T00:00:00.000Z',261,604,8640,true,'/previews/npc-dialogue-prompt.webp',null,array['Dialogue','NPC','Prompts']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000002','golden-hour-lighting','Golden Hour Lighting Study','A lighting study of a masonry courtyard at sunset. Long warm shadows contrast with cool sky fill to keep narrow passages legible.','builder','Reference','Intermediate',null,true,'published','2026-12-13T00:00:00.000Z','2026-12-13T00:00:00.000Z',207,253,6750,true,'/previews/golden-hour-lighting.webp',null,array['Lighting','Environment','Atmosphere']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000001','drone-control-hud','Drone Control HUD','A compact controller display with a central drone view and quick access to battery, signal, and equipment state.','ui-design','Showcase','Intermediate','Use the attached preview as a reference for implementing Drone Control HUD in a Roblox Studio project.

1. Group live telemetry and supplementary controls by reading order.

2. Keep navigation and device status usable with large text.

3. Preview the HUD with rapidly changing connection and battery states.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-12T00:00:00.000Z','2026-12-12T00:00:00.000Z',305,375,10400,false,'/previews/drone-control-hud.webp',null,array['HUD','Sci-Fi','Interface']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000002','maple-temple-district','Maple Temple District','An autumn town built around a temple approach, layered gates, and small market alleys. Broad roof silhouettes lead the player toward the center.','builder','Showcase','Advanced',null,true,'published','2026-12-11T00:00:00.000Z','2026-12-11T00:00:00.000Z',298,296,12100,true,'/previews/maple-temple-district.webp',null,array['Environment','Village','Map']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000003','plasma-orb-particles','Plasma Orb Particles','A magic orb with branching lightning, a bright core, and a contained ground effect. The breakdown focuses on depth and contrast during its charge-up.','vfx-artist','Reference','Intermediate',null,true,'published','2026-12-10T00:00:00.000Z','2026-12-10T00:00:00.000Z',246,305,9200,true,'/previews/plasma-orb-particles.webp',null,array['Particles','Magic','Lighting']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000004','block-rig-movement-study','Block Rig Movement Study','A jump timing study that makes the take-off, airborne pose, and landing read clearly on a blocky character rig.','animator','Tutorial','Beginner','Use the attached preview as a reference for implementing Block Rig Movement Study in a Roblox Studio project.

1. Key the take-off and landing poses around a clear motion arc.

2. Offset the arms so the silhouette reads at the jump apex.

3. Verify the cycle at full speed and at half speed.

Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest.',true,'published','2026-12-09T00:00:00.000Z','2026-12-09T00:00:00.000Z',165,250,4800,true,'/previews/block-rig-movement-study.webp',null,array['Movement','Rigging','Keyframes']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000008','woodland-market-props','Woodland Market Props','A handmade collection of barrels, crates, and lanterns designed for a small forest market. Moss and edge wear tie the props together.','3d-models','Showcase','Beginner',null,true,'published','2026-12-08T00:00:00.000Z','2026-12-08T00:00:00.000Z',181,192,6900,false,'/previews/woodland-market-props.webp',null,array['Props','Medieval','Low Poly']);
insert into public.resources (creator_id,slug,title,description,category,type,difficulty,prompt,ownership_confirmed,status,created_at,published_at,likes,saves,views,free,demo_image,demo_download,tags) values ('00000000-0000-4000-8000-000000000006','moonbase-key-art','Moonbase Key Art','A playful thumbnail composition with oversized equipment and an astronaut hero. The simplified palette makes the image legible at small sizes.','gfx-artist','Showcase','Beginner',null,true,'published','2026-12-07T00:00:00.000Z','2026-12-07T00:00:00.000Z',159,129,5230,true,'/previews/moonbase-key-art.webp',null,array['Thumbnail','Key Art','Sci-Fi']);

commit;
