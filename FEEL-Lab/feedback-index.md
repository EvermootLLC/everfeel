# EverFeel reference

Select a name to open the corresponding example in EverFeel. The three-digit number also works in library search. See the [guide](README.md) for browser equivalents and limitations.


## Animation

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 001 | [Crossfade](../EverFeel.html#feedback-1) | Blend the stride clip into a hop. | Blend |
| 002 | [Stride parameter](../EverFeel.html#feedback-2) | Drive the stride length parameter. | Stride |
| 003 | [Play pose](../EverFeel.html#feedback-3) | Enter a different animation state. | Salute / Jump / Stand |
| 004 | [Playback speed](../EverFeel.html#feedback-4) | Accelerate the stride clip. | Speed gain |
| 005 | [Sprite sequence](../EverFeel.html#feedback-5) | Step through a 4 × 4 texture atlas. | Cycles |

## Audio

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 006 | [Distortion](../EverFeel.html#feedback-6) | Saturate the signal with a waveshaper. | Strength |
| 007 | [Echo](../EverFeel.html#feedback-7) | Add a delayed copy with decaying repeats. | Wet mix |
| 008 | [High-pass filter](../EverFeel.html#feedback-8) | Remove low frequencies below the cutoff. | Cutoff |
| 009 | [Low-pass filter](../EverFeel.html#feedback-9) | Remove high frequencies above the cutoff. | Damping |
| 010 | [Reverb](../EverFeel.html#feedback-10) | Add a synthesized room response. | Wet mix |
| 011 | [Mix transition](../EverFeel.html#feedback-11) | Crossfade between two mixer snapshots. | Strength |
| 012 | [Sample player](../EverFeel.html#feedback-12) | Play one source with varying pitch. | Knock / Ping / Thump / Click |
| 013 | [Pitch sweep](../EverFeel.html#feedback-13) | Raise the playback rate of successive strikes. | Pitch rise |
| 014 | [Stereo pan](../EverFeel.html#feedback-14) | Move the source across the stereo field. | Pan range |
| 015 | [Volume envelope](../EverFeel.html#feedback-15) | Lower source gain over time. | Fade depth |
| 016 | [Playlist](../EverFeel.html#feedback-16) | Schedule four effects in the chosen order. | Forward / Reverse / Alternating |
| 017 | [Master control](../EverFeel.html#feedback-17) | Control the entire mix together. | Mute / resume / Stop |
| 018 | [Mix memory](../EverFeel.html#feedback-18) | Save a quiet mix, recall it or reset the local bank. | Save at 23% / Recall / Reset to 70% / Save at 94% |
| 019 | [Routed sound](../EverFeel.html#feedback-19) | Route one effect through the SFX bus. | Knock / Ping / Thump / Click |
| 020 | [Voice control](../EverFeel.html#feedback-20) | Silence voice A independently of its neighbors. | Mute / resume / Stop |
| 021 | [Voice fade](../EverFeel.html#feedback-21) | Fade voice A while the others continue. | Strength |
| 022 | [Track control](../EverFeel.html#feedback-22) | Control the SFX bus while UI stays audible. | Mute / resume / Stop |
| 023 | [Track fade](../EverFeel.html#feedback-23) | Fade the SFX bus separately. | Strength |
| 024 | [Track pitch](../EverFeel.html#feedback-24) | Pitch the SFX bus while UI stays unchanged. | Strength |
| 025 | [Sound hit](../EverFeel.html#feedback-25) | Play a single clip outside the mixer. | Knock / Ping / Thump / Click |

## Camera

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 026 | [Camera shake](../EverFeel.html#feedback-26) | Shake the camera around its current pose. | Strength |
| 027 | [Camera zoom](../EverFeel.html#feedback-27) | Magnify the view using lens zoom. | Zoom |
| 028 | [Camera roll](../EverFeel.html#feedback-28) | Roll the camera around the viewing axis. | Roll |
| 029 | [Impact kick](../EverFeel.html#feedback-29) | Send a damped upward kick. | Strength |
| 030 | [Cancel impulse](../EverFeel.html#feedback-30) | Clear a sustained shake early. | Strength |
| 031 | [Directional impulse](../EverFeel.html#feedback-31) | Kick sideways from a directional source. | Strength |
| 032 | [Camera transition](../EverFeel.html#feedback-32) | Blend to a second camera pose. | Strength |
| 033 | [Near clipping](../EverFeel.html#feedback-33) | Move the near plane through the cube. | Near plane |
| 034 | [Fade](../EverFeel.html#feedback-34) | Fade the viewport to black and back. | Strength |
| 035 | [Field of view](../EverFeel.html#feedback-35) | Widen the perspective lens. | Angle gain |
| 036 | [Flash](../EverFeel.html#feedback-36) | Apply one short light wash. | Brightness |
| 037 | [Orthographic zoom](../EverFeel.html#feedback-37) | Change the scale of an orthographic view. | Strength |

## Debug

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 038 | [Pause clock](../EverFeel.html#feedback-38) | Pause the exhibit clock while the lab keeps running. | Resume at |
| 039 | [Annotation](../EverFeel.html#feedback-39) | Display an annotation without changing the animation. | Timing / Camera / Mix |
| 040 | [Console message](../EverFeel.html#feedback-40) | Write one entry to the browser console. | Log / Info |

## Events

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 041 | [Named event](../EverFeel.html#feedback-41) | Dispatch a named event to one listener. | Ready · A / Collect · B / Finish · C |
| 042 | [Weighted event](../EverFeel.html#feedback-42) | Choose a listener with a weighted draw. | Chance of A |
| 043 | [Event sequence](../EverFeel.html#feedback-43) | Dispatch three ordered callbacks. | A → B → C / C → B → A |

## Sequences

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 044 | [Group playback](../EverFeel.html#feedback-44) | Run a group of feedback players together. | A / A + B / All |
| 045 | [Chain](../EverFeel.html#feedback-45) | Schedule three players with an adjustable gap. | Step interval |
| 046 | [Playback control](../EverFeel.html#feedback-46) | Stop the center player while its neighbors continue. | Stop B at |
| 047 | [Target reference](../EverFeel.html#feedback-47) | Resolve a target reference, then play a dependent cue. | A / B / C |

## Objects

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 048 | [Broadcast](../EverFeel.html#feedback-48) | Broadcast a float to both receivers. | Amount |
| 049 | [Collision gate](../EverFeel.html#feedback-49) | Test a 3D collision, trigger or pass-through. | Disable / Trigger / Solid |
| 050 | [Flat collision gate](../EverFeel.html#feedback-50) | Test a planar collision, trigger or pass-through. | Disable / Trigger / Solid |
| 051 | [Remove object](../EverFeel.html#feedback-51) | Dispose the mesh and free its resources. | Switch at |
| 052 | [Toggle rotation](../EverFeel.html#feedback-52) | Disable the rotation behavior. | Switch at |
| 053 | [Height envelope](../EverFeel.html#feedback-53) | Drive height with a one-shot float envelope. | Amount |
| 054 | [Spawn copies](../EverFeel.html#feedback-54) | Instantiate copies around the target. | Copies |
| 055 | [Visibility layer](../EverFeel.html#feedback-55) | Move the mesh to a hidden camera layer. | Switch at |
| 056 | [Radio pulse](../EverFeel.html#feedback-56) | Send a repeating signal to two listeners. | Amount |
| 057 | [Surface property](../EverFeel.html#feedback-57) | Set material properties over time. | Amount |
| 058 | [Toggle object](../EverFeel.html#feedback-58) | Hide the target without destroying it. | Switch at |

## Haptics

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 059 | [Pulse clip](../EverFeel.html#feedback-59) | Preview a multi-pulse clip. | Amplitude |
| 060 | [Continuous pulse](../EverFeel.html#feedback-60) | Sustain a changing vibration envelope. | Amplitude |
| 061 | [Cutoff](../EverFeel.html#feedback-61) | Cut off the vibration at a chosen point. | Stop at |
| 062 | [Accent](../EverFeel.html#feedback-62) | Play one short emphasis pulse. | Amplitude |
| 063 | [Pulse pattern](../EverFeel.html#feedback-63) | Choose a preset vibration pattern. | Tap / Double / Heavy |
| 064 | [Rising pulse](../EverFeel.html#feedback-64) | Increase vibration from silence to a peak. | Amplitude |

## Lighting

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 065 | [Point light](../EverFeel.html#feedback-65) | Illuminate the cube with a gold point light. | Intensity |
| 066 | [Surface glow](../EverFeel.html#feedback-66) | Project a soft radial glow onto a flat panel. | Intensity |

## Loops

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 067 | [Repeat sequence](../EverFeel.html#feedback-67) | Repeat the complete A → B → C sequence. | Repeats |
| 068 | [Loop from marker](../EverFeel.html#feedback-68) | Play A once and loop from the B marker. | Repeats |

## Particles

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 069 | [Particle burst](../EverFeel.html#feedback-69) | Create a fresh emitter for each burst. | Density |
| 070 | [Fountain](../EverFeel.html#feedback-70) | Restart the same fountain emitter. | Density |
| 071 | [Vortex](../EverFeel.html#feedback-71) | Run a swirling instanced particle field. | Density |
| 072 | [Vortex expansion](../EverFeel.html#feedback-72) | Expand the active vortex radius. | Radius |

## Pauses

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 073 | [Wait for completion](../EverFeel.html#feedback-73) | Wait for A to finish before starting the pause. | Pause |
| 074 | [Pause sequence](../EverFeel.html#feedback-74) | Pause the sequence while A is still playing. | Pause |

## Physics

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 075 | [Blast force](../EverFeel.html#feedback-75) | Apply outward impulses to a cluster of rigid bodies. | Strength |
| 076 | [Planar blast](../EverFeel.html#feedback-76) | Restrict the explosion to a vertical plane. | Strength |
| 077 | [Gravity](../EverFeel.html#feedback-77) | Drop a body in adjustable local gravity. | Gravity |
| 078 | [Launch body](../EverFeel.html#feedback-78) | Launch a tumbling body in three dimensions. | Strength |
| 079 | [Planar launch](../EverFeel.html#feedback-79) | Apply velocity and spin in two dimensions. | Strength |

## Post effects

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 080 | [Bloom](../EverFeel.html#feedback-80) | Spread highlights around bright edges. | Bloom |
| 081 | [Wide bloom](../EverFeel.html#feedback-81) | Spread highlights around bright edges. | Bloom |
| 082 | [Soft bloom](../EverFeel.html#feedback-82) | Spread highlights around bright edges. | Bloom |
| 083 | [Channel shift](../EverFeel.html#feedback-83) | Cross-mix the RGB channels. | Channel mix |
| 084 | [Reverse channel shift](../EverFeel.html#feedback-84) | Cross-mix the RGB channels. | Channel mix |
| 085 | [Color split](../EverFeel.html#feedback-85) | Offset red and blue samples away from the center. | Separation |
| 086 | [Strong color split](../EverFeel.html#feedback-86) | Offset red and blue samples away from the center. | Separation |
| 087 | [Soft color split](../EverFeel.html#feedback-87) | Offset red and blue samples away from the center. | Separation |
| 088 | [High contrast](../EverFeel.html#feedback-88) | Raise contrast and reduce saturation. | Contrast |
| 089 | [Deep contrast](../EverFeel.html#feedback-89) | Raise contrast and reduce saturation. | Contrast |
| 090 | [Color grade](../EverFeel.html#feedback-90) | Apply warm highlights and violet shadows. | Grade |
| 091 | [Depth focus](../EverFeel.html#feedback-91) | Keep the center in focus and blur other depths. | Aperture |
| 092 | [Deep focus blur](../EverFeel.html#feedback-92) | Keep the center in focus and blur other depths. | Aperture |
| 093 | [Light focus blur](../EverFeel.html#feedback-93) | Keep the center in focus and blur other depths. | Aperture |
| 094 | [Exposure](../EverFeel.html#feedback-94) | Lift the image in linear light. | Exposure |
| 095 | [Film grain](../EverFeel.html#feedback-95) | Add animated luminance noise. | Grain |
| 096 | [Coarse grain](../EverFeel.html#feedback-96) | Add animated luminance noise. | Grain |
| 097 | [Profile blend](../EverFeel.html#feedback-97) | Blend a color and vignette profile in and out. | Volume blend |
| 098 | [Strong profile blend](../EverFeel.html#feedback-98) | Blend a color and vignette profile in and out. | Volume blend |
| 099 | [Lens warp](../EverFeel.html#feedback-99) | Bend the edges with radial lens distortion. | Distortion |
| 100 | [Wide lens warp](../EverFeel.html#feedback-100) | Bend the edges with radial lens distortion. | Distortion |
| 101 | [Gentle lens warp](../EverFeel.html#feedback-101) | Bend the edges with radial lens distortion. | Distortion |
| 102 | [Motion blur](../EverFeel.html#feedback-102) | Sample along the moving subject’s horizontal path. | Shutter |
| 103 | [Long shutter](../EverFeel.html#feedback-103) | Sample along the moving subject’s horizontal path. | Shutter |
| 104 | [Cylindrical projection](../EverFeel.html#feedback-104) | Compress the sides with a cylindrical projection. | Projection |
| 105 | [Wide projection](../EverFeel.html#feedback-105) | Compress the sides with a cylindrical projection. | Projection |
| 106 | [Filter sweep](../EverFeel.html#feedback-106) | Sweep a champagne grading band across the image. | Filter gain |
| 107 | [Vignette](../EverFeel.html#feedback-107) | Darken the corners around the subject. | Falloff |
| 108 | [Dark vignette](../EverFeel.html#feedback-108) | Darken the corners around the subject. | Falloff |
| 109 | [Soft vignette](../EverFeel.html#feedback-109) | Darken the corners around the subject. | Falloff |
| 110 | [Warmth](../EverFeel.html#feedback-110) | Shift the white point toward amber. | Warmth |
| 111 | [Golden tint](../EverFeel.html#feedback-111) | Shift the white point toward amber. | Warmth |

## Rendering

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 112 | [Flicker](../EverFeel.html#feedback-112) | Modulate the material’s emissive intensity. | Strength |
| 113 | [Distance fog](../EverFeel.html#feedback-113) | Add distance fog to the 3D objects. | Strength |
| 114 | [Wave line](../EverFeel.html#feedback-114) | Shape a polyline with a sine wave. | Strength |
| 115 | [Material swap](../EverFeel.html#feedback-115) | Swap the gold surface for graphite. | Swap at |
| 116 | [Metal finish](../EverFeel.html#feedback-116) | Change roughness and metalness together. | Strength |
| 117 | [Blink](../EverFeel.html#feedback-117) | Toggle visibility at a low blink rate. | Strength |
| 118 | [Scene scanlines](../EverFeel.html#feedback-118) | Send one scanline uniform to both materials. | Strength |
| 119 | [Surface scanlines](../EverFeel.html#feedback-119) | Apply a scanline uniform to the central mesh only. | Strength |
| 120 | [Sky gradient](../EverFeel.html#feedback-120) | Blend a sky gradient into the horizon. | Strength |
| 121 | [Sprite swap](../EverFeel.html#feedback-121) | Swap the sprite’s texture. | Swap at |
| 122 | [Sprite tint](../EverFeel.html#feedback-122) | Tint the sprite. | Strength |
| 123 | [Sprite opacity](../EverFeel.html#feedback-123) | Fade the sprite to transparent. | Strength |
| 124 | [Texture scroll](../EverFeel.html#feedback-124) | Scroll the texture horizontally. | Strength |
| 125 | [Texture repeat](../EverFeel.html#feedback-125) | Increase the texture repeat count. | Strength |
| 126 | [Motion trail](../EverFeel.html#feedback-126) | Trace the moving target’s recent path. | Trail length |

## Scenes

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 127 | [Load scene](../EverFeel.html#feedback-127) | Mount a second scene with nine towers. | Load at |
| 128 | [Unload scene](../EverFeel.html#feedback-128) | Remove the city scene and release its resources. | Unload at |

## Springs

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 129 | [Color spring](../EverFeel.html#feedback-129) | Spring from graphite to a warm gold tint. | Strength |
| 130 | [Height spring](../EverFeel.html#feedback-130) | Spring a single height value. | Strength |
| 131 | [Planar spring](../EverFeel.html#feedback-131) | Drive X and Y with one damped response. | Strength |
| 132 | [Spatial spring](../EverFeel.html#feedback-132) | Offset all three spatial axes. | Strength |
| 133 | [Four-axis spring](../EverFeel.html#feedback-133) | Drive three scale axes and a rotation together. | Strength |

## Typography

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 134 | [Text opacity](../EverFeel.html#feedback-134) | Fade the label toward transparent. | Amount |
| 135 | [Letter spacing](../EverFeel.html#feedback-135) | Change spacing between individual glyphs. | Amount |
| 136 | [Text tint](../EverFeel.html#feedback-136) | Interpolate the text tint. | Amount |
| 137 | [Score counter](../EverFeel.html#feedback-137) | Count from zero to a target XP value. | Amount |
| 138 | [Large counter](../EverFeel.html#feedback-138) | Count above the safe integer range using BigInt. | Amount |
| 139 | [Ink expansion](../EverFeel.html#feedback-139) | Expand the ink around each glyph. | Amount |
| 140 | [Type size](../EverFeel.html#feedback-140) | Change the sampled font size. | Amount |
| 141 | [Line spacing](../EverFeel.html#feedback-141) | Separate lines in a single label. | Amount |
| 142 | [Outline color](../EverFeel.html#feedback-142) | Shift the outline hue. | Amount |
| 143 | [Outline width](../EverFeel.html#feedback-143) | Thicken the outline independently of the fill. | Amount |
| 144 | [Paragraph spacing](../EverFeel.html#feedback-144) | Separate two paragraphs. | Amount |
| 145 | [Soft edges](../EverFeel.html#feedback-145) | Soften text edges with a blur. | Amount |
| 146 | [Replace label](../EverFeel.html#feedback-146) | Swap the destination name. | Swap at |
| 147 | [Text reveal](../EverFeel.html#feedback-147) | Reveal the label one character at a time. | Reveal speed |
| 148 | [Word spacing](../EverFeel.html#feedback-148) | Expand the space between words. | Amount |

## Time

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 149 | [Freeze frame](../EverFeel.html#feedback-149) | Stop the local motion clock, then resume. | Hold |
| 150 | [Slow motion](../EverFeel.html#feedback-150) | Slow only the test object’s clock. | Slowdown |

## Transform

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 151 | [Destination](../EverFeel.html#feedback-151) | Move toward the orange destination. | Distance |
| 152 | [Face target](../EverFeel.html#feedback-152) | Turn the pointer toward the target. | Turn |
| 153 | [Position](../EverFeel.html#feedback-153) | Animate the local height. | Strength |
| 154 | [Position shake](../EverFeel.html#feedback-154) | Add a decaying position disturbance. | Strength |
| 155 | [Position spring](../EverFeel.html#feedback-155) | Spring into a lateral offset. | Strength |
| 156 | [Orbit pivot](../EverFeel.html#feedback-156) | Orbit around the orange pivot. | Strength |
| 157 | [Rotation](../EverFeel.html#feedback-157) | Turn around the vertical axis. | Strength |
| 158 | [Rotation shake](../EverFeel.html#feedback-158) | Add an angular disturbance. | Strength |
| 159 | [Rotation spring](../EverFeel.html#feedback-159) | Rotate with damped overshoot. | Strength |
| 160 | [Scale](../EverFeel.html#feedback-160) | Resize the object uniformly. | Strength |
| 161 | [Scale shake](../EverFeel.html#feedback-161) | Vary size rapidly around its starting scale. | Strength |
| 162 | [Scale spring](../EverFeel.html#feedback-162) | Expand past the target and settle. | Strength |
| 163 | [Attach to carrier](../EverFeel.html#feedback-163) | Attach the cube to a moving carrier. | Strength |
| 164 | [Squash & stretch](../EverFeel.html#feedback-164) | Compress and stretch at constant volume. | Strength |
| 165 | [Elastic squash](../EverFeel.html#feedback-165) | Oscillate around the resting shape. | Strength |
| 166 | [Wiggle](../EverFeel.html#feedback-166) | Rock around two axes with lateral sway. | Strength |

## Styling

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 167 | [Background color](../EverFeel.html#feedback-167) | Blend graphite into bronze. | Amount |
| 168 | [Border color](../EverFeel.html#feedback-168) | Shift the border from gold to copper. | Amount |
| 169 | [Corner radius](../EverFeel.html#feedback-169) | Round all four corners. | Amount |
| 170 | [Border width](../EverFeel.html#feedback-170) | Increase border thickness. | Amount |
| 171 | [Apply style](../EverFeel.html#feedback-171) | Apply a success class to the component. | Switch at |
| 172 | [Font size](../EverFeel.html#feedback-172) | Resize the text without changing the icon. | Amount |
| 173 | [Icon tint](../EverFeel.html#feedback-173) | Tint the icon. | Amount |
| 174 | [Opacity](../EverFeel.html#feedback-174) | Fade the entire element. | Amount |
| 175 | [Rotate](../EverFeel.html#feedback-175) | Rotate around the component center. | Amount |
| 176 | [Scale](../EverFeel.html#feedback-176) | Scale the element uniformly. | Amount |
| 177 | [Resize](../EverFeel.html#feedback-177) | Change the element width and height. | Amount |
| 178 | [Theme switch](../EverFeel.html#feedback-178) | Load a different scoped stylesheet. | Switch at |
| 179 | [Change copy](../EverFeel.html#feedback-179) | Replace the label. | Switch at |
| 180 | [Label color](../EverFeel.html#feedback-180) | Animate the label color. | Amount |
| 181 | [Transform origin](../EverFeel.html#feedback-181) | Shift the pivot under a rotated element. | Amount |
| 182 | [Translate](../EverFeel.html#feedback-182) | Translate the component. | Amount |
| 183 | [Visibility](../EverFeel.html#feedback-183) | Hide the component while keeping layout space. | Switch at |

## Interface

| ID | Feedback | Demonstration | First control |
|---|---|---|---|
| 184 | [Group opacity](../EverFeel.html#feedback-184) | Fade a group including all children. | Amount |
| 185 | [Pointer blocking](../EverFeel.html#feedback-185) | Tap the card to test input passing to the base layer. | Switch at |
| 186 | [Cursor](../EverFeel.html#feedback-186) | Move the mouse over the card to see the cursor. | Crosshair / Wait / Grab / Help |
| 187 | [Floating text](../EverFeel.html#feedback-187) | Float the XP reward upward and fade out. | Amount |
| 188 | [Graphic tint](../EverFeel.html#feedback-188) | Round and tint the graphic. | Amount |
| 189 | [Background fade](../EverFeel.html#feedback-189) | Crossfade the background colors. | Amount |
| 190 | [Image rotation](../EverFeel.html#feedback-190) | Rotate and tint the image. | Amount |
| 191 | [Image opacity](../EverFeel.html#feedback-191) | Fade only the image. | Amount |
| 192 | [Image fill](../EverFeel.html#feedback-192) | Fill the diamond from the bottom up. | Amount |
| 193 | [Image glow](../EverFeel.html#feedback-193) | Switch to a glowing image filter. | Switch at |
| 194 | [Image hit test](../EverFeel.html#feedback-194) | Tap the diamond to test hit detection. | Switch at |
| 195 | [Icon swap](../EverFeel.html#feedback-195) | Swap the icon silhouette. | Switch at |
| 196 | [Pattern offset](../EverFeel.html#feedback-196) | Scroll a repeating image pattern. | Amount |
| 197 | [Pattern scale](../EverFeel.html#feedback-197) | Change the texture repeat size. | Amount |
| 198 | [Anchor](../EverFeel.html#feedback-198) | Reposition the element by its parent anchors. | Amount |
| 199 | [Offset](../EverFeel.html#feedback-199) | Move the element relative to its resting point. | Amount |
| 200 | [Pivot](../EverFeel.html#feedback-200) | Rotate around a changing pivot. | Amount |
| 201 | [Width](../EverFeel.html#feedback-201) | Add width to the base rectangle. | Amount |
| 202 | [Change label](../EverFeel.html#feedback-202) | Replace the text node. | Switch at |
| 203 | [Text color](../EverFeel.html#feedback-203) | Change the text color. | Amount |
| 204 | [Text size](../EverFeel.html#feedback-204) | Animate the label size. | Amount |
| 205 | [Video player](../EverFeel.html#feedback-205) | Play a silent, embedded WebM test clip. | Normal / Half speed / Fast / Pause halfway |
