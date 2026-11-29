function createMikuBalls(layer, reducedMotion) {
  const { Bodies, Body, Composite, Engine, Sleeping } = Matter;
  const engine = Engine.create({ enableSleeping: true, positionIterations: 8 });
  engine.gravity.y = 1.5;

  // The sprite has transparent margins. Fit the collision shape to the plush.
  const size = 56, width = 52, height = 42;
  const sideInset = (size - width) / 2, floorInset = (size - height) / 2;
  const tick = 1000 / 60;
  const sprites = new Map();
  let walls = [], viewWidth = 0, viewHeight = 0;
  let frame = null, previousTime = 0, accumulated = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
  }

  function render(body) {
    const sprite = sprites.get(body);
    sprite.style.setProperty('--x', (body.position.x - size / 2) + 'px');
    sprite.style.setProperty('--height', (viewHeight - body.position.y - size / 2) + 'px');
  }

  function resize() {
    const w = layer.clientWidth, h = layer.clientHeight;
    if (w === viewWidth && h === viewHeight) return;
    for (const wall of walls) Composite.remove(engine.world, wall);
    const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true });
    walls = [
      wall(w / 2, h - floorInset + 50, w + 200, 100),
      wall(w / 2, floorInset - 50, w + 200, 100),
      wall(sideInset - 50, h / 2, 100, h),
      wall(w - sideInset + 50, h / 2, 100, h)
    ];
    Composite.add(engine.world, walls);
    for (const body of sprites.keys()) {
      Body.setPosition(body, {
        x: clamp(body.position.x, size / 2, w - size / 2),
        y: clamp(body.position.y + h - viewHeight, size / 2, h - size / 2)
      });
      Sleeping.set(body, false);
    }
    viewWidth = w;
    viewHeight = h;
  }

  function settleWithoutMotion() {
    // Pack directly into the nearest available stack without animating a drop.
    const columns = Math.max(1, 1 + Math.floor((viewWidth - size) / width));
    const firstX = (viewWidth - (columns - 1) * width) / 2;
    const levels = Array(columns).fill(viewHeight - size / 2);
    const bodies = [...sprites.keys()].sort((a, b) => b.position.y - a.position.y);
    for (const body of bodies) {
      if (!body.isStatic) {
        const preferred = clamp(Math.round((body.position.x - firstX) / width), 0, columns - 1);
        let column = preferred;
        for (let offset = 1; levels[column] < size / 2 && offset < columns; offset++) {
          if (levels[preferred - offset] >= size / 2) column = preferred - offset;
          else if (levels[preferred + offset] >= size / 2) column = preferred + offset;
        }
        Body.setPosition(body, { x: firstX + column * width, y: Math.max(size / 2, levels[column]) });
        levels[column] -= height;
        Sleeping.set(body, true);
      }
      render(body);
    }
  }

  function update(now) {
    frame = null;
    if (reducedMotion.matches) {
      settleWithoutMotion();
      return;
    }
    accumulated += clamp(now - previousTime, 0, 3 * tick);
    previousTime = now;
    while (accumulated >= tick / 2) {
      Engine.update(engine, tick / 2);
      accumulated -= tick / 2;
    }
    let moving = false;
    for (const body of sprites.keys()) {
      render(body);
      if (!body.isSleeping && !body.isStatic) moving = true;
    }
    if (moving) frame = requestAnimationFrame(update);
  }

  function start() {
    if (frame !== null || !sprites.size) return;
    accumulated = 0;
    previousTime = performance.now();
    frame = requestAnimationFrame(update);
  }

  function wakePile() {
    // A sleeping ball may have just lost the ball that was supporting it.
    for (const body of sprites.keys()) Sleeping.set(body, false);
    start();
  }

  function launchPosition(x, y) {
    if (reducedMotion.matches) return { x, y };
    const occupied = [...sprites.keys()];
    let nearest, bestDistance = Infinity;
    function consider(cx, cy) {
      const distance = (cx - x) ** 2 + (cy - y) ** 2;
      if (distance >= bestDistance) return;
      if (occupied.some(({ position }) => Math.abs(position.x - cx) < width && Math.abs(position.y - cy) < height)) return;
      nearest = { x: cx, y: cy };
      bestDistance = distance;
    }
    consider(x, y);
    if (!nearest) {
      // Rapid clicks can fill the launch point. Start beside it in free space.
      for (let cy = size / 2; cy <= viewHeight - size / 2; cy += height + 1) {
        for (let cx = size / 2; cx <= viewWidth - size / 2; cx += width + 1) consider(cx, cy);
      }
    }
    return nearest || { x, y };
  }

  function toss(sourceImage) {
    resize();
    const source = sourceImage.getBoundingClientRect();
    const vx = (Math.random() - 0.5) * 12;
    const x = source.left + source.width / 2 + (reducedMotion.matches ? vx * 24 : 0);
    const startAt = launchPosition(clamp(x, size / 2, viewWidth - size / 2),
      clamp(source.top + source.height / 2, size / 2, viewHeight - size / 2));
    const body = Bodies.polygon(startAt.x, startAt.y, 8, 1, { friction: 0.35, restitution: 0.45 });
    Body.scale(body, width / (body.bounds.max.x - body.bounds.min.x), height / (body.bounds.max.y - body.bounds.min.y));
    Body.setInertia(body, Infinity);
    Body.setVelocity(body, { x: vx, y: -3 - Math.random() * 4 });
    Composite.add(engine.world, body);
    const sprite = new Image(size, size);
    sprite.src = 'media/event/ball.png';
    sprite.alt = 'Miku’s ball. Drag or use the arrow keys to move it.';
    sprite.draggable = false;
    sprite.tabIndex = 0;
    sprites.set(body, sprite);
    render(body);
    layer.append(sprite);
    start();

    let grabX, grabY, lastMove, throwX, throwY;
    sprite.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || body.isStatic) return;
      event.preventDefault();
      sprite.focus({ preventScroll: true });
      grabX = event.clientX - body.position.x;
      grabY = event.clientY - body.position.y;
      lastMove = event.timeStamp;
      throwX = throwY = 0;
      Body.setStatic(body, true);
      sprite.setPointerCapture(event.pointerId);
    });
    sprite.addEventListener('pointermove', event => {
      if (!event.isPrimary || !sprite.hasPointerCapture(event.pointerId)) return;
      const x = clamp(event.clientX - grabX, size / 2, viewWidth - size / 2);
      const y = clamp(event.clientY - grabY, size / 2, viewHeight - size / 2);
      const elapsed = Math.max(8, event.timeStamp - lastMove);
      throwX = clamp((x - body.position.x) * tick / elapsed, -23, 23);
      throwY = clamp((y - body.position.y) * tick / elapsed, -23, 23);
      lastMove = event.timeStamp;
      Body.setPosition(body, { x, y });
      render(body);
      wakePile();
    });
    sprite.addEventListener('lostpointercapture', event => {
      if (!event.isPrimary || !sprite.isConnected) return;
      Body.setStatic(body, false);
      if (event.timeStamp - lastMove > 90) throwX = throwY = 0;
      Body.setVelocity(body, { x: throwX, y: throwY });
      wakePile();
    });
    sprite.addEventListener('keydown', event => {
      const dx = reducedMotion.matches ? width : 16;
      const step = { ArrowLeft: [-dx, 0], ArrowRight: [dx, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[event.key];
      if (!step) return;
      event.preventDefault();
      Body.setPosition(body, {
        x: clamp(body.position.x + step[0], size / 2, viewWidth - size / 2),
        y: clamp(body.position.y + step[1], size / 2, viewHeight - size / 2)
      });
      Body.setVelocity(body, { x: 0, y: 0 });
      render(body);
      wakePile();
    });
  }

  window.addEventListener('resize', () => {
    if (sprites.size) { resize(); start(); }
  });
  reducedMotion.addEventListener('change', wakePile);

  function clear() {
    cancelAnimationFrame(frame);
    frame = null;
    sprites.clear();
    layer.replaceChildren();
    Composite.clear(engine.world, false);
    Engine.clear(engine);
    walls = [];
    viewWidth = viewHeight = 0;
  }

  return { toss, clear };
}
