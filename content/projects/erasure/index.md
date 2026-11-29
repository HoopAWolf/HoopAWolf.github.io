+++
title = "Erasure"
date = 2022-04-01
description = "A C++ engine built around an Entity Component System, and the tower-drawing game we made on it."

[extra]
kind = "School"
stack = ["C++", "GLSL", "OpenGL", "ECS"]
role = "Renderer system, batch rendering, multiple shader support"

[[extra.images]]
src = "shot-1.jpg"
alt = "Erasure gameplay: drawn towers along a spiral path"
+++

Erasure was a team project built on a custom OpenGL game engine driven by an Entity Component System.

Players draw towers and place them on the map, then cast spells to upgrade those towers or unleash abilities on the ground.

I was responsible for the renderer system. Batch rendering was the core of it: grouping draws so the engine makes far fewer calls per frame. I also added support for multiple shaders.
