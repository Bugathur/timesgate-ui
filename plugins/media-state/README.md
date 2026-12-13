# Metric animation states

Uses existing `render()`, Canvas, `tg.update()` and screen assignment APIs with `tg.media` and `tg.sources`. Select a shared source and three imported resources in the panel. A value equal to Idle value selects the idle resource; a failed fetch or Error value selects the error resource; other values select active. No device traffic occurs until the plugin is assigned.

Animations are uploaded only when the selected asset changes. The upstream server render contract accepts up to 40 frames with one playback interval. For longer or variably timed animations, this plugin uses the existing SDK device command to select the complete locally hosted GIF once per state and screen assignment, preserving every frame through native playback. Short constant-timing loops use the existing Canvas renderer. Imported original files are never modified.
