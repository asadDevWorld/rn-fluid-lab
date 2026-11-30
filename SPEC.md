# fluid-lab: behaviour spec

Written from the behaviour of three earlier demos (a two-blob metaball with touch, a slider with a
metaball thumb, and a dual-sided balance slider) and from what a fluid showcase should be. Built from
this document, with the blob rendering written from scratch.

## Goal

Three screens of gooey, physical interactions drawn with Skia:

1. Blobs: six blobs with simple spring physics float in a container; drag any blob and the others are
   pulled toward it by a soft attraction and merge when close (metaball threshold); release and they
   spring apart. Pinch does nothing; double tap adds a blob (max 10).
2. Goo slider: a horizontal slider whose thumb is a droplet; as you drag fast, the droplet stretches
   toward the track and leaves a trail of smaller drops that merge back. The value label sits in the
   drop.
3. Balance: a two-sided slider (left and right labels) where a single blob slides between the sides,
   the sides' labels scale with the share, and the track colour mixes between the two side colours.

## Rendering

All blobs are drawn as circles into a Skia layer with a blur, then a colour matrix sharpens the alpha
(the classic goo filter), so touching circles merge smoothly. Colours are a gradient across the canvas
clipped by the goo.

## Physics (UI thread)

Each blob has position and velocity. Per frame: velocity += (attraction toward dragged blob) +
(repulsion between blobs within 1.4 radii) + damping; positions clamp to the container with a bounce.
The dragged blob follows the finger exactly.

Haptics on merge events (two blobs crossing the merge distance).

## Not in scope

Persisting state, exporting images.
