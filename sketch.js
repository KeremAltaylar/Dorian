var inc, scl, magv;
var cols, rows;
var fr;
var zoff = 0;
var particles = [];
var particles2 = [];
var flowfield;
var cr, cg, cb, dr, dg, db;
var indexk = 0;
var sw1, sw2, speed2;

// Store the current hash
var seedHash;
var isFirstRun = true;

// PRNG helper variables
let fxAlphabet = "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

function generateHash() {
  return "oo" + Array(49).fill(0).map(_ => fxAlphabet[(Math.random() * fxAlphabet.length) | 0]).join('');
}

function initPRNG(hash) {
  let b58dec = (str) => str.split('').reduce((p, c, i) => p + fxAlphabet.indexOf(c) * (Math.pow(fxAlphabet.length, str.length - i - 1)), 0);
  let fxhashTrunc = hash.slice(2);
  let regex = new RegExp(".{" + ((fxhashTrunc.length / 4) | 0) + "}", 'g');
  let hashes = fxhashTrunc.match(regex).map(h => b58dec(h));
  let sfc32 = (a, b, c, d) => {
    return () => {
      a |= 0; b |= 0; c |= 0; d |= 0;
      var t = (a + b | 0) + d | 0;
      d = d + 1 | 0;
      a = b ^ b >>> 9;
      b = c + (c << 3) | 0;
      c = c << 21 | c >>> 11;
      c = c + t | 0;
      return (t >>> 0) / 4294967296;
    }
  };
  fxrand = sfc32(...hashes);
}

function initVars() {
  // Base width for scaling
  let baseWidth = 1000; 
  let ratio = windowWidth / baseWidth;

  // We must consume random numbers in the same order as original to maintain consistency if desired,
  // but since we are refactoring, we just need a consistent order for THIS version.
  
  inc = fxrandRange(20, 40, 0.1);
  scl = fxrandRange(120, 250, 1) * ratio; // Scale the grid size
  magv = fxrandRange(0.1, 5, 0.1) * ratio; // Scale the vector magnitude
  
  cr = fxrandRange(0, 200, 1);
  cg = fxrandRange(100, 110, 1);
  cb = fxrandRange(200, 250, 1);
  dr = fxrandRange(0, 100, 1);
  dg = fxrandRange(150, 200, 1);
  db = fxrandRange(10, 150, 1);
  
  sw1 = fxrandRange(0.1, 0.5, 0.1) * ratio; // Scale stroke weight
  sw2 = fxrandRange(0.1, 0.5, 0.1) * ratio;
  speed2 = fxrandRange(10, 30, 10) * ratio; // Scale speed
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  
  // Initialize with existing fxhash on first run
  if (typeof fxhash !== 'undefined') {
    seedHash = fxhash;
  } else {
    seedHash = generateHash();
  }
  
  initSketch();
}

function initSketch() {
  initPRNG(seedHash);
  initVars();
  
  cols = floor(windowWidth / scl);
  rows = floor(windowHeight / scl);
  fr = createP("");
  flowfield = new Array(cols * rows);
  
  // Reset arrays
  particles = [];
  particles2 = [];
  
  let ratio = windowWidth / 1000; // Same ratio as in initVars
  
  for (i = 0; i < 200; i++) {
    particles[i] = new Particle(
      cr,
      cg,
      cb,
      (fxrand() * i) / 5 * ratio + windowWidth / 3,
      (fxrand() * i) / 3 * ratio + windowHeight / 3,
      sw1,
      speed2
    );
  }
  for (i = 0; i < 300; i++) {
    particles2[i] = new Particle2(
      dr,
      dg,
      db,
      (fxrand() * i) / 2 * ratio + windowWidth / 8,
      (fxrand() * i) / 5 * ratio + windowHeight / 7,
      sw2,
      i // This 'i' passed as 'spd' to Particle2? No, Particle2(..., sw, i) -> 'i' is passed as last arg.
        // Particle2 definition: function Particle2(r, g, b, x, y, stw) { ... } 
        // Wait, Particle2 definition in particle.js has 6 arguments.
        // In sketch.js line 48 (original), it passed 'i' as 7th argument.
        // Let's check particle.js again.
        // function Particle2(r, g, b, x, y, stw) 
        // It ignores the 7th argument. So 'i' is ignored.
    );
  }
  
  if (typeof colback !== 'undefined') {
    background(colback);
  } else {
    background(0);
  }
  
  zoff = 0;
  indexk = 0;
  
  window.$fxhashFeatures = {
    O: magv,
    oo: inc,
    oOo: scl,
  };
}

function mousePressed() {
  seedHash = generateHash();
  initSketch();
  loop(); // Ensure loop is running if it stopped
}


function draw() {
  if (indexk > 600) {
    noLoop();
  }
  var yoff = 0;
  for (var y = 0; y < rows; y++) {
    var xoff = 0;
    for (var x = 0; x < cols; x++) {
      var index = x + y * cols;
      flowfield[index] = v;
      var angle = xoff;
      var v = p5.Vector.fromAngle(angle);
      v.setMag(magv);
      xoff += inc;
      // stroke(255, 130);
      // push();
      // translate(x * scl, y * scl);
      // rotate(v.heading());
      // strokeWeight(0.1);
      // line(0, 0, scl, 0);
      // pop(); //fill(r);

      //rect(scl * x, scl * y, scl, scl);
    }
    yoff += inc;
    zoff += 0.8;
  }
  for (var i = 0; i < particles.length; i++) {
    particles[i].follow(flowfield);
    particles[i].update();
    particles[i].edges();
    particles[i].show();
  }
  for (var i = 0; i < particles2.length; i++) {
    particles2[i].follow(flowfield);
    particles2[i].update();
    particles2[i].edges();
    particles2[i].show();
  }
  push();
  rectMode(RADIUS);
  fill(150, 0.6 * sin(millis() * 4000));
  noStroke();
  rect(
    windowWidth / 2,
    windowHeight / 2,
    windowWidth / 2 - 30,
    windowHeight / 2 - 30
  );
  pop();
  indexk = indexk + 1;
  //console.log(indexk);
  stroke(0);
  strokeWeight(20);
  rect(10, 10, windowWidth - 20, windowHeight - 20);
  stroke(0);
  strokeWeight(20);
  rect(20, 20, windowWidth - 40, windowHeight - 40);
}
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initSketch();
  loop();
}

function fxrandRange(min, max, step) {
  value = Math.round((fxrand() * (max - min)) / step);
  return value * step + min;
}

