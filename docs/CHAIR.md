# Furniture credits

The seven-seat living room is a demonstration arrangement.

Beige Sofa by [Scopia Visual Interfaces Systems, s.l.](http://www.scopia.es) via [Sweet Home 3D](https://www.sweethome3d.com/free-3d-models/), [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). Converted OBJ to GLB, aligned the meshes, added texture coordinates and ambient occlusion, changed the colours and upholstery, and adapted the original cushion meshes into seven tapered modules with rounded arms and animated them along an arc.

[Coffee Table Round 01](https://polyhaven.com/a/coffee_table_round_01) and [Rough Linen](https://polyhaven.com/a/rough_linen) from Poly Haven under [CC0](https://polyhaven.com/license). The 1K table and maps are packed into GLB. The woven fabric uses the diffuse and normal maps.

Sectional.tsx uses the Scopia seat pad and accent cushion from beige_sofa.glb. For a finished showroom sectional, replace the row in HeroSet.tsx with the new GLB and remove the per-module animation. Check the floor, table clearance and close-up framing before changing the label.

## Walkthrough

The opening uses a 12 m square WebGL interior in `src/components/LivingRoom.tsx`. The garden visible outside the windows is a tone-mapped panorama. The camera path, orbit damping, furniture assembly and adaptive resolution are in `HeroSet.tsx`. The separate lower room section still accepts `public/models/room.glb`.

The local models, photograph and texture sources are listed in [furniture credits](../public/furniture-credits.txt). Check the opening, close-up, all four sides and the return scroll after moving a prop. Keep the camera path clear of the pendants and plant pots.

# Demo chair

[Sheen Chair by Eric Chadwick for Wayfair, LLC (2020)](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair), released under CC0 1.0. Authored in 3ds Max. The original is stored at public/sheen-chair.glb. The homepage uses public/sheen-chair-web.glb with Meshopt geometry, WebP textures up to 768 pixels and only the default materials. It is a demonstration only.

Add the showroom's own chair as public/models/chair.glb with top-level parts named Seat, Backrest, Frame, LeftArm and RightArm. Supply public/models/room.glb for the living room sequence.
