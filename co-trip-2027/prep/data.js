// The body prep plan: weeks, sessions, moves, targets and what the Sarge says. Edit this file to change the plan.
// The lines under "say" match recordings in audio/. Change a line and its recording no longer matches.
window.PREP = {
  people: ['Casey', 'Kenny', 'Cade', 'Kevin'],
  firstMonday: [2026, 11, 28], // Year, month (0 is January), day.
  firstChair: [2027, 1, 26],
  tripWeek: 9,

  // One row per week. "level" picks the numbers for each move below.
  weeks: [
    { phase: 'Wake up', level: 0, sets: 2, goal: 'Learn the moves. Stop each set while you still have a few good reps left.' },
    { phase: 'Wake up', level: 0, sets: 2, goal: 'Same moves, cleaner. Some soreness is expected, and it should be milder than last week.' },
    { phase: 'Build', level: 1, sets: 3, goal: 'A third set of most moves, and slightly higher numbers.' },
    { phase: 'Build', level: 1, sets: 3, goal: 'Slow the lowering part down. That is the part that riding taxes most.' },
    { phase: 'Build', level: 1, sets: 3, goal: 'Halfway. Retest your four numbers. A good week to ride a local hill.' },
    { phase: 'Peak', level: 2, sets: 3, goal: 'The hardest two weeks begin. Legs should feel worked, not wrecked.' },
    { phase: 'Peak', level: 2, sets: 3, goal: 'Top week. Hit every session if you can.' },
    { phase: 'Sharpen', level: 2, sets: 2, goal: 'One less set. Finish your last hard leg session by Friday, Feb 19.' },
    { phase: 'Rest up', level: 0, sets: 1, goal: 'One easy session by Wednesday, then rest. Show up fresh on Friday.' },
  ],

  kits: {
    body: { label: 'Body weight', note: 'A wall, a stair and a floor.' },
    basic: { label: 'Dumbbells', note: 'One or two dumbbells. A loaded backpack works too.' },
    gym: { label: 'Full gym', note: 'Machines, barbells and cardio gear.' },
  },

  sessions: [
    { name: 'Legs', line: 'The burn, handled at home', moves: ['squat', 'lunge', 'wallsit', 'sideplank'] },
    { name: 'Stay upright', line: 'Edges, falls and getting back up', moves: ['sidelunge', 'hinge', 'pushup', 'heeltoe'] },
    { name: 'Engine', line: 'Lungs, landings and balance', moves: ['engine', 'stepdown', 'hop', 'balance'] },
  ],

  warmup: ['March in place, 1 minute', '10 easy squats, only as deep as feels good', '10 leg swings each side, front to back', '10 slow ankle circles each way', '10 trunk turns, side to side'],

  // amount: the number for each level. each: true means per side. pace: rough seconds per rep. maxSets keeps a session near 30 minutes.
  moves: {
    squat: {
      name: 'Slow squat', works: 'Front of thighs, glutes', amount: [10, 12, 15], pace: 5,
      why: 'You ride in a half squat, and your thighs work as brakes on every turn. Brakes means muscles working while they lengthen, which is the kind of work that leaves you sore. Slow lowering is practice for that.',
      how: ['Feet shoulder width, whole foot on the floor', 'Take 3 full seconds to lower', 'Stand up at normal speed'],
      kit: { body: 'Arms out front for balance.', basic: 'Hold one dumbbell against your chest.', gym: 'Leg press or barbell squat. Keep the 3 second lower.' },
      easier: 'Sit down to a chair and stand back up.',
      say: "The slow squat! Three full seconds down, like you're lowering a grand piano onto a sleeping baby. Chest up! Whole foot on the floor! This is what keeps day two from becoming a wheelchair situation. DOWN!",
    },
    lunge: {
      name: 'Reverse lunge', works: 'Thighs and glutes, one leg at a time', amount: [8, 10, 12], each: true, pace: 4,
      why: 'Your two legs do different jobs on a board, and the back one often tires first. Training one at a time stops the strong leg from covering for the weak one.',
      how: ['Step straight back', 'Lower the back knee toward the floor', 'Push through the front foot to stand'],
      kit: { body: 'Hands on hips or out for balance.', basic: 'A dumbbell in each hand, arms hanging.', gym: 'Rear foot on a bench, or a Smith machine lunge.' },
      easier: 'Hold a counter and go half as deep.',
      say: 'Reverse lunge! Step back, drop that knee, and drive up like the floor insulted your mother! One leg at a time, because on a snowboard, your back leg does all the complaining. I will not hear it!',
    },
    wallsit: {
      name: 'Wall sit', works: 'Front of thighs', amount: [25, 40, 60], timed: true,
      why: 'Long runs and flat cat tracks mean holding a crouch without a break. This is the closest thing to that burn in a living room.',
      how: ['Back flat on the wall', 'Knees over ankles, thighs near level', 'Breathe. Do not hold your breath'],
      kit: { body: 'Any clear wall.', basic: 'Rest a dumbbell on your thighs.', gym: 'Hold a weight plate, or pause halfway down on the leg press.' },
      easier: 'Slide up so your hips sit well above your knees.',
      say: 'Wall sit! Back flat, thighs level, mouth SHUT! Your legs will burn. That burn is the last mile of a Vail run, and it has come to your living room to introduce itself. Shake its hand! HOLD!',
    },
    sideplank: {
      name: 'Side plank', works: 'Sides of the waist, hips', amount: [15, 25, 40], each: true, timed: true,
      why: 'You turn a board by twisting through your middle. A stronger middle steers better and takes load off the lower back.',
      how: ['Elbow under your shoulder', 'Lift hips until you make a straight line', 'Hold, then switch sides'],
      kit: { body: 'On a rug or towel.', basic: 'Rest a light dumbbell on your top hip.', gym: 'Side plank, or a standing cable hold with arms out front.' },
      easier: 'Bend your knees and hold from there. Sore shoulder? Do a front plank.',
      say: 'Side plank! Elbow under shoulder, hips UP! You steer a snowboard with your middle, and yours has been marinating in queso since 2017. Straight as a flagpole, gentlemen! I salute flagpoles.',
    },
    sidelunge: {
      name: 'Side lunge', works: 'Inner thighs, glutes', amount: [6, 8, 10], each: true, pace: 4,
      why: 'Inner thighs keep the board under you when an edge catches. Daily life barely uses them, so they are often a surprise sore spot.',
      how: ['Step wide to one side', 'Sit back over that foot, other leg straight', 'Push back to the middle'],
      kit: { body: 'Hands together at your chest.', basic: 'Hold one dumbbell at your chest.', gym: 'Cable or machine inner thigh squeeze, plus light side lunges.' },
      easier: 'Take a smaller step and stay higher.',
      say: 'Side lunge! Step wide, sit back, push home! These are your inner thighs. You forgot you had them. Catch one edge in Colorado and they will send you a strongly worded letter. MOVE!',
    },
    hinge: {
      name: 'One-leg hinge', works: 'Hamstrings, glutes, lower back', amount: [8, 10, 12], each: true, pace: 4,
      why: 'Hamstrings team up with the thighs to steady the knee, and your back works all day in a bent-over stance. This trains both, plus balance.',
      how: ['Stand on one leg, knee slightly bent', 'Tip forward from the hips, back flat', 'Stand tall and squeeze your glutes'],
      kit: { body: 'Reach both hands toward the floor.', basic: 'Hold dumbbells and lower them along your shin.', gym: 'Barbell Romanian deadlift: the same tip forward, on two feet.' },
      easier: 'Keep both feet down, or touch a wall. Cranky back? Do glute bridges on the floor.',
      say: 'One-leg hinge! Flat back, soft knee, reach for the floor like you dropped your last taco! This is hamstrings and backside, the brakes of the human body. And you, sir, need BRAKES!',
    },
    pushup: {
      name: 'Push-up', works: 'Chest, arms, shoulders', amount: [6, 10, 12], pace: 3,
      why: 'After years away you will fall, and every fall means pushing yourself up off the snow. That is why arms and chest often ache after day one.',
      how: ['Hands a bit wider than your shoulders', 'Body in one straight line', 'Lower slowly, push up hard'],
      kit: { body: 'On the floor.', basic: 'Floor push-ups, or press dumbbells lying down.', gym: 'Bench press or chest press machine.' },
      easier: 'Put your hands on a counter or the edge of a sturdy couch.',
      say: "Push-ups! You are going to fall down. I've seen you walk. Every fall means shoving your whole sorry carcass up off the snow, forty times before lunch. So push the planet AWAY from you!",
    },
    heeltoe: {
      name: 'Heel and toe raises', works: 'Calves, shins', amount: [15, 20, 25], pace: 3,
      why: 'Rising on your toes and rocking on your heels is how a board changes edges. Calves and shins burn early in people who have not ridden in years.',
      how: ['Fingertips on a wall', 'Up on your toes, pause', 'Back on your heels, toes up. That is one'],
      kit: { body: 'Flat floor.', basic: 'A dumbbell in one hand, the other on the wall.', gym: 'Calf raise machine, then toe raises against a wall.' },
      easier: 'Do them sitting down.',
      say: 'Heel raises and toe raises! Up on the toes, then back on the heels! That is literally how you turn a snowboard. Tiny muscles, enormous consequences. I once wept over a calf cramp. ONCE!',
    },
    engine: {
      name: 'Hard and easy intervals', works: 'Heart and lungs', rounds: [6, 7, 8], amount: [30, 40, 45], timed: true, easy: 60,
      why: 'Riding is short hard bursts with a chairlift rest between them. Frisco sits around 9,000 feet, so each burst will feel harder there. Fitter lungs help you recover on the lift.',
      how: ['Go hard enough that talking is tough', 'Then move gently until the timer ends', 'Repeat for every round'],
      kit: { body: 'Stairs, a steady step, or a brisk hill.', basic: 'Step-ups on a sturdy step, light dumbbells if you like.', gym: 'Bike, rower or stair machine.' },
      easier: 'Walk fast instead. A bike is easier on sore knees.',
      say: "The engine! Go hard, then go easy, then go hard AGAIN! There is less air up there, and what's left is freezing. I want lungs like a pair of church organs! Climb those stairs like there's brisket at the top!",
    },
    stepdown: {
      name: 'Slow step-down', maxSets: 2, works: 'Front of thighs, knee control', amount: [6, 8, 10], each: true, pace: 5,
      why: 'This is downhill in slow motion: one leg lowering your whole weight under control. It may be the most trip-specific move here.',
      how: ['Stand on the bottom stair', 'Reach one heel to the floor over 3 seconds', 'Barely touch, then stand back up'],
      kit: { body: 'Bottom stair, hand near the rail.', basic: 'Hold a dumbbell in each hand.', gym: 'Use a taller box, or a slow one-leg press.' },
      easier: 'Use a lower step, or a thick book against a wall.',
      say: "Step-downs! Slow! SLOWER! I've seen glaciers in more of a hurry! Lowering yourself under control is the whole secret of riding downhill. Touch that heel down like a ninja with a mortgage!",
    },
    hop: {
      name: 'Skater hop', maxSets: 2, works: 'Hips, thighs, landing control', amount: [6, 8, 10], each: true, pace: 3,
      why: 'Bumps and side slips push you off balance. Landing soft and holding still teaches your hips and knees to catch you.',
      how: ['Push off one foot, sideways', 'Land softly on the other, knee bent', 'Freeze for 2 seconds before going back'],
      kit: { body: 'Clear floor and shoes with grip.', basic: 'Same hop, no weights. Go a bit wider.', gym: 'Same hop over a line or a low hurdle.' },
      easier: 'Step sideways instead of hopping. Everyone should step in weeks 1 and 2.',
      say: "Skater hops! Leap sideways, land soft, and FREEZE! Stick it like a stamp! If you wobble, I'll see it. I see everything. I haven't blinked since 1994. HOP!",
    },
    balance: {
      name: 'One-leg balance', maxSets: 2, works: 'Ankles, hips', amount: [20, 30, 40], each: true, timed: true,
      why: 'Balance fades when you do not use it, and eight years is a long gap. It also comes back quickly with practice.',
      how: ['Stand on one foot, knee soft', 'Look at one spot', 'Switch sides when the time is up'],
      kit: { body: 'Near a wall. Too easy? Close your eyes.', basic: 'Stand on a folded towel or pillow.', gym: 'Stand on a balance pad or half ball.' },
      easier: 'Keep one fingertip on the wall.',
      say: 'One-leg balance! Stand there. On one leg. Like a majestic, emotionally unavailable flamingo. Your ankles are learning to save your life. Too easy? Close your eyes and meet your MAKER!',
    },
  },

  // The four numbers to track. marks: a fair start, halfway, and ready for the trip.
  tests: {
    wall: { name: 'Wall sit', unit: 'sec', marks: [30, 60, 90], buys: 'Long runs without stopping for your thighs' },
    squat: { name: 'Slow squats in a row', unit: 'reps', marks: [12, 20, 30], buys: 'Legs that still turn after lunch' },
    plank: { name: 'Side plank, weaker side', unit: 'sec', marks: [20, 30, 45], buys: 'Steering from your middle, less back ache' },
    leg: { name: 'One-leg balance, weaker leg', unit: 'sec', marks: [20, 30, 45], buys: 'Saves instead of falls' },
  },

  feels: ['Fresh', 'A bit sore', 'Very sore', 'Something hurts'],

  lines: {
    intro: "ATTENTION, gentlemen! I am Sergeant Chet Thunderfist. I have a mustache, two ex-wives, and thighs like bridge cables. In eight weeks you will strap a plank to your feet and throw yourselves down a mountain in Colorado. Some of you haven't ridden in EIGHT YEARS! Your quads have filed for retirement. DENIED! Three sessions a week. Thirty minutes. No excuses. Now get up, get moving, and don't be a pussy!",
    rest: "Rest is OVER! Back to work! That couch will still be there when you're a legend! GO, GO, GO!",
    done: "Session COMPLETE! Look at you! Sweaty, trembling, magnificent! I'm not crying, that's protein leaving my eyes. Drink some water, and tell your brothers you did it, so they feel small. DISMISSED!",
    week: "Every session! A full week! I haven't been this proud since I arm-wrestled a moose to a respectful draw. Rest up, soldier. Monday, we ride again!",
    slack: "Zero sessions. ZERO! I've met decorative pillows with more fight in them! The mountain doesn't care about your busy week. One session. Thirty minutes. Get off that couch before it files for custody!",
  },
};
