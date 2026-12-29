// Trip facts and prices. Everything the planner offers lives here, so edit this file to change an option.
// Prices are rough per-person planning estimates carried over from the first planner, not quotes.
window.TRIP = {
  people: ['Casey', 'Kenny', 'Cade', 'Kevin'],
  nights: 3,
  // The Monday flight that "leave by" times are worked out from.
  flightHome: { label: 'UA 1422, 5:50 PM', minutes: 17 * 60 + 50 },

  days: [
    { id: 'fri', short: 'Fri', label: 'Fri Feb 26', ski: true },
    { id: 'sat', short: 'Sat', label: 'Sat Feb 27', ski: true },
    { id: 'sun', short: 'Sun', label: 'Sun Feb 28', ski: true },
    { id: 'mon', short: 'Mon', label: 'Mon Mar 1', ski: false },
  ],

  // Ticket prices per person, checked 2026-12-29 and rounded up. None is for our exact dates, so they use the high end.
  // Vail: vail.com prices via vailvacay.com, $209 (Tue Feb 23) to $259 (Sat Feb 13) online. Keystone's day price is assumed to match.
  // Copper: $279 on onthesnow.com, which doesn't say if that is the online or window price.
  mountains: {
    keystone: { label: 'Keystone', advance: 260, link: 'https://www.keystoneresort.com/plan-your-trip/lift-access/tickets.aspx' },
    vail: { label: 'Vail', advance: 260, link: 'https://www.vail.com/plan-your-trip/lift-access/tickets.aspx' },
    copper: { label: 'Copper', advance: 280, link: 'https://www.coppercolorado.com/tickets-passes/lift-tickets/tickets/' },
    // Friday only. The price is one seen for a night ticket on 2026-12-28, rounded. It changes by date.
    night: { label: 'Keystone at night, if there\'s time', place: 'keystone', advance: 155, friday: true, opens: 16 * 60, closes: 19 * 60, link: 'https://www.keystoneresort.com/the-mountain/about-the-mountain/night-skiing-and-riding.aspx' },
    none: { label: 'Not skiing' },
  },

  tickets: {
    advance: { label: 'Day tickets bought online early' },
    // About halfway between Vail's highest window price ($374) and Copper's $279.
    window: { label: 'Day tickets at the window', perDay: 330 },
    pass: { label: 'We already have passes', perDay: 0 },
  },

  // Board and boots together, per day for a 3-day rental booked online, from each shop's site on 2026-12-29.
  // Charter lists West Vail with its Avon prices. The Mountain Sports and resort prices are guesses.
  gear: {
    bluevalley: { label: 'Blue Valley Ski, Silverthorne', perDay: 27, links: [['Blue Valley Ski', 'https://www.bluevalleyski.com/keystone-snowboard-rentals/']] },
    christy: { label: 'Christy Sports, Frisco', perDay: 35, links: [['Christy Sports, Frisco', 'https://christysports.com/store-locations/frisco.html']] },
    amr: { label: 'Mountain Sports / Epic Mountain, Silverthorne', perDay: 30, links: [['Mountain Sports Outlet, Silverthorne', 'https://www.mountainsportsoutlet.com/collections/winter-rentals'], ['Epic Mountain Rentals', 'https://www.epicmountainrentals.com/']] },
    charter: { label: 'Charter Sports, at our resort', perDay: 56, links: [['Charter Sports', 'https://chartersports.com/']] },
    resort: { label: 'Resort base shop', perDay: 60, links: [['Copper rentals', 'https://www.coppercolorado.com/lessons-rentals/rentals/']] },
    fly: { label: 'Fly with my own gear', flat: 90, links: [['United ski and snowboard bags', 'https://www.united.com/en/us/fly/travel/baggage/sports-equipment.html']] },
    own: { label: 'My own gear, no rental', perDay: 0 },
  },

  // Typical prices that fill in each item until someone types their own. rent is per day, from Blue Valley (helmet, jacket, pants, boots).
  // buy is about the middle of the ranges in two beginner gear guides (wildhornoutfitters.com, allmountainsport.com). The bag is a guess.
  items: {
    board: { label: 'Snowboard and bindings', rent: 27, buy: 550 },
    boots: { label: 'Boots', rent: 15, buy: 225 },
    helmet: { label: 'Helmet', rent: 8, buy: 100 },
    goggles: { label: 'Goggles', buy: 90 },
    clothes: { label: 'Jacket and pants', rent: 30, buy: 300 },
    accessories: { label: 'Gloves, base layers, socks', buy: 140 },
    bag: { label: 'Snowboard bag', buy: 75 },
  },
  itemChoices: ['Own', 'Rent', 'Buy'],

  // Where the group can pick up rentals on Friday. at = a place below, so the drive is timed.
  pickups: {
    none: { label: 'No pickup on Friday' },
    bluevalley: { label: 'Blue Valley, Silverthorne', at: 'silverthorne', address: '246 Rainbow Dr, Silverthorne, CO 80498', hours: 'Open 8 AM to 6 PM. For a Saturday start, you can pick up from about 1 PM on Friday.' },
    amr: { label: 'Mountain Sports, Silverthorne', at: 'silverthorne', address: '167 Meraly Way, Silverthorne, CO 80498', hours: 'Check the hours with the shop.' },
    christy: { label: 'Christy Sports, Frisco', at: 'frisco', address: '805 N Summit Blvd, Frisco, CO 80443', hours: 'Open 8 AM to 6 PM. For a Saturday start, you can pick up from 3 PM on Friday.' },
    charter: { label: 'Charter Sports, at our resort', at: 'base', address: '2284 South Frontage Road West, Vail, CO 81657', hours: 'Usually open 8 AM to 6 PM. For a Saturday start, you can pick up from 3 PM on Friday.' },
    resort: { label: 'A shop at the mountain' },
    other: { label: 'Somewhere else on the way', detour: 15 },
  },

  // Friday's timing, in minutes. Landing is Casey's flight. The rest are allowances we chose.
  friday: { landing: 10 * 60 + 25, airport: 80, lunch: 45, pickup: 45, snow: 30 },

  // Booked for everyone. Casey chose to show the name and address here. Never add a confirmation or room number: this page is public.
  lodging: {
    name: "Marriott's StreamSide – Birch", place: 'West Vail, right off I-70', address: '2284 South Frontage Road West, Vail, CO 81657', cost: 0, checkin: '4 PM', checkout: '10 AM',
    link: 'https://www.marriottvacationclubs.com/experiences/resorts/marriotts-streamside-birch.html',
  },

  // Typical rates at Denver airport with taxes and fees, from van-suv-rental.com 2026-12-29 (dates around New Year), rounded. The minivan is that site's lowest price. Not quotes.
  // Friday late morning to Monday afternoon is just over 3 days, which is usually billed as 4.
  rentalDays: 4,
  cars: {
    midsuv: { label: 'Midsize SUV', perDay: 115, note: 'Cheapest, but tight for four adults with boards and bags. Ask about a roof rack.' },
    bigsuv: { label: 'Full-size SUV', perDay: 180, note: 'More room for four adults with boards. Ask for AWD or 4WD.' },
    van: { label: 'Minivan', perDay: 155, note: 'This is the lowest price seen, so expect more. It has the most room inside, but many are front-wheel drive, so ask about AWD and tires.' },
    shuttle: { label: 'No car: airport shuttle and free buses', note: 'Add a real quote for the shuttle. It also makes Keystone, Copper and a Monday brewery stop harder to reach.' },
  },
  // For the whole group. Gas is about 320 miles at 20 mpg and $3.10 a gallon. Parking is 3 nights at $15 (vailvacay.com).
  carExtras: { gas: 50, parking: 45 },
  carLinks: [
    ['Kayak, Denver airport', 'https://www.kayak.com/Denver-Intl-Airport-Car-Rentals.DEN.cap.ksp'],
    ['Priceline, Denver airport', 'https://www.priceline.com/rental-car-deals/en-us/DEN/denver-international-airport-car-rentals.ssp'],
    ['Airport shuttle', 'https://www.epicmountainexpress.com/'],
    ['Free Vail town bus', 'https://www.vail.gov/government/departments/transportation-services/bus-information'],
    ['Road conditions', 'https://www.cotrip.org'],
  ],

  // Meals to plan, and rough guesses per person for each way of covering them.
  // Eating out starts from the Vail menu prices on vailvacay.com (December 2026), plus 9.4% tax and a tip.
  meals: [
    { id: 'fri-l', label: 'Fri lunch', kind: 'lunch' }, { id: 'fri-d', label: 'Fri dinner', kind: 'dinner' },
    { id: 'sat-b', label: 'Sat breakfast', kind: 'breakfast' }, { id: 'sat-l', label: 'Sat lunch', kind: 'lunch' }, { id: 'sat-d', label: 'Sat dinner', kind: 'dinner' },
    { id: 'sun-b', label: 'Sun breakfast', kind: 'breakfast' }, { id: 'sun-l', label: 'Sun lunch', kind: 'lunch' }, { id: 'sun-d', label: 'Sun dinner', kind: 'dinner' },
    { id: 'mon-b', label: 'Mon breakfast', kind: 'breakfast' }, { id: 'mon-l', label: 'Mon lunch', kind: 'lunch' },
  ],
  mealChoices: {
    groceries: { label: 'Groceries', breakfast: 5, lunch: 7, dinner: 12 },
    out: { label: 'Eat out', breakfast: 18, lunch: 30, dinner: 45 },
    mountain: { label: 'On the mountain', lunch: 30 },
    skip: { label: 'On our own', breakfast: 0, lunch: 0, dinner: 0 },
  },
  groceryStores: ['City Market', 'Safeway'],
  restaurants: ['Westside Cafe', 'Joy Sushi', 'May Palace'],

  // Routing results from OSRM (OpenStreetMap roads), 2026-12-29: [miles, minutes] on clear roads. base = West Vail.
  drives: {
    'den>keystone': [99.18, 129.4], 'den>copper': [102.32, 129.9], 'den>vail': [120.98, 149.5], 'den>base': [122.84, 150.1],
    'base>keystone': [41.11, 53.1], 'keystone>base': [40.66, 51.4],
    'base>vail': [3.58, 5.8], 'vail>base': [3.18, 4.8],
    'base>copper': [23.81, 30.4], 'copper>base': [23.46, 28.5],
    'base>den': [122.91, 151.4],
    // The shop stops are estimates, worked out from the routes above.
    'den>silverthorne': [87, 113], 'silverthorne>keystone': [12, 17], 'silverthorne>vail': [34, 37], 'silverthorne>copper': [15, 18], 'silverthorne>base': [36, 38],
    'den>frisco': [92, 118], 'frisco>keystone': [10, 20], 'frisco>vail': [29, 32], 'frisco>copper': [10, 13], 'frisco>base': [31, 34],
  },

  // Monday stops on the way to the airport. drive = minutes from West Vail to the stop, then the stop to the airport.
  breweries: {
    'odell-sloans': { label: "Odell, Sloan's Lake in Denver", place: '1625 Perry St, Denver, CO 80204', at: [39.7424, -105.0397], drive: [119.6, 38.0], monday: 'Opens at 11 AM on Mondays. It is close to the direct route.', link: 'https://www.odellbrewing.com/locations/sloans-lake-brewhouse/' },
    'odell-fortcollins': { label: 'Odell, Fort Collins', place: '800 E Lincoln Ave, Fort Collins, CO 80524', at: [40.5895, -105.0633], drive: [186.3, 76.6], monday: 'Opens at noon on Mondays. Adds nearly 2 hours of driving.', link: 'https://www.odellbrewing.com/locations/fort-collins' },
    none: { label: 'Straight to the airport' },
  },
  oldStops: ['odell-sloans', 'odell-fivepoints', 'odell-fortcollins'],
  sadPanda: {
    why: 'Sad Panda is a coffee stout from Horse & Dragon Brewing in Fort Collins. Their taproom opens at 2 PM on Mondays, which is too late for a 5:50 PM flight. On Fridays it opens at noon, but going there from the airport adds nearly 2 hours of driving on the way to Vail.',
    link: 'https://www.horseanddragonbrewing.com/',
  },

  places: {
    den: { label: 'Denver airport', query: 'Denver International Airport', at: [39.8494, -104.6738] },
    base: { label: 'West Vail', query: 'West Vail, CO', at: [39.6295, -106.4185] },
    keystone: { label: 'Keystone', query: 'Keystone River Run Village, Keystone, CO', at: [39.6051, -105.9414] },
    vail: { label: 'Vail', query: 'Vail Village Parking Garage, Vail, CO', at: [39.6419, -106.3722] },
    copper: { label: 'Copper', query: 'Copper Mountain Resort, CO', at: [39.5014, -106.1561] },
    silverthorne: { label: 'Silverthorne', query: 'Silverthorne, CO', at: [39.6305, -106.0713] },
    frisco: { label: 'Frisco', query: 'Frisco, CO', at: [39.5866, -106.0936] },
  },

  // Points along the highways, only to give the map lines a sensible shape.
  shapes: (() => {
    const toFrisco = [[39.774, -104.846], [39.78, -104.99], [39.784, -105.11], [39.706, -105.27], [39.742, -105.52], [39.706, -105.7], [39.679, -105.91], [39.63, -106.07]];
    const toCopper = [...toFrisco, [39.5744, -106.0975], [39.54, -106.14]];
    const overThePass = [[39.503, -106.15], [39.53, -106.217], [39.61, -106.28]];
    const westward = [...overThePass, [39.6419, -106.3722]];
    return {
      'den>silverthorne': toFrisco.slice(0, -1), 'den>frisco': toFrisco, 'silverthorne>base': [[39.5744, -106.0975], [39.54, -106.14], ...westward], 'frisco>base': [[39.5744, -106.0975], [39.54, -106.14], ...westward],
      'silverthorne>vail': [[39.5744, -106.0975], [39.54, -106.14], ...overThePass], 'frisco>vail': [[39.5744, -106.0975], [39.54, -106.14], ...overThePass],
      'den>keystone': [...toFrisco, [39.627, -106.04]], 'den>copper': toCopper, 'den>vail': [...toCopper, ...overThePass], 'den>base': [...toCopper, ...westward],
      'keystone>base': [[39.627, -106.04], [39.6, -106.08], [39.5744, -106.0975], [39.54, -106.14], ...westward],
      'copper>base': westward, 'vail>base': [],
    };
  })(),

  // Tasks in the group's ClickUp list. Only members of the workspace can open them.
  tasks: [
    ['Lodging', 'https://app.clickup.com/t/1k5e7v6verm'],
    ['Lift tickets', 'https://app.clickup.com/t/1k5e7v6verj'],
    ['Car / transportation', 'https://app.clickup.com/t/1k5e7v6verk'],
  ],
};
