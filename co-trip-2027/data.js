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

  mountains: {
    keystone: { label: 'Keystone', advance: 210, link: 'https://www.keystoneresort.com/plan-your-trip/lift-access/tickets.aspx' },
    vail: { label: 'Vail', advance: 210, link: 'https://www.vail.com/plan-your-trip/lift-access/tickets.aspx' },
    copper: { label: 'Copper', advance: 180, link: 'https://www.coppercolorado.com/tickets-passes/lift-tickets/tickets/' },
    // Friday only. Its ticket price isn't known yet, so it is listed as not counted.
    night: { label: 'Keystone at night, if there\'s time', place: 'keystone', advance: null, friday: true, link: 'https://www.keystoneresort.com/the-mountain/about-the-mountain/night-skiing-and-riding.aspx' },
    none: { label: 'Not skiing' },
  },

  tickets: {
    advance: { label: 'Day tickets bought online early' },
    window: { label: 'Day tickets at the window', perDay: 300 },
    pass: { label: 'I already have a pass', perDay: 0 },
  },

  gear: {
    bluevalley: { label: 'Blue Valley Ski, Silverthorne', perDay: 25, link: 'https://www.bluevalleyski.com/' },
    christy: { label: 'Christy / Charter Sports', perDay: 28, link: 'https://christysports.com/store-locations/frisco.html' },
    amr: { label: 'Mountain Sports / Epic Mountain Rentals', perDay: 30, link: 'https://www.mountainsportsoutlet.com/collections/winter-rentals' },
    resort: { label: 'Resort base shop', perDay: 60, link: 'https://www.coppercolorado.com/lessons-rentals/rentals/' },
    fly: { label: 'Fly with my own gear', flat: 90, link: 'https://www.united.com/en/us/fly/travel/baggage/sports-equipment.html' },
    own: { label: 'My own gear, no rental', perDay: 0 },
  },

  items: { board: 'Snowboard', boots: 'Boots', bag: 'Snowboard bag', helmet: 'Helmet', goggles: 'Goggles', accessories: 'Winter accessories' },
  itemChoices: ['Own', 'Rent', 'Buy'],

  // Booked for everyone. Casey chose to show the name and address here. Never add a confirmation or room number: this page is public.
  lodging: {
    name: "Marriott's StreamSide – Birch", place: 'West Vail, right off I-70', address: '2284 South Frontage Road West, Vail, CO 81657', cost: 0, checkin: '4 PM', checkout: '10 AM',
    link: 'https://www.marriottvacationclubs.com/experiences/resorts/marriotts-streamside-birch.html',
  },

  transport: {
    rental: { label: 'Share a rental car' },
    shuttle: { label: 'Airport shuttle, then the free bus' },
  },

  // Routing results from OSRM (OpenStreetMap roads), 2026-12-29: [miles, minutes] on clear roads. base = West Vail.
  drives: {
    'den>keystone': [99.18, 129.4], 'den>copper': [102.32, 129.9], 'den>vail': [120.98, 149.5], 'den>base': [122.84, 150.1],
    'base>keystone': [41.11, 53.1], 'keystone>base': [40.66, 51.4],
    'base>vail': [3.58, 5.8], 'vail>base': [3.18, 4.8],
    'base>copper': [23.81, 30.4], 'copper>base': [23.46, 28.5],
    'base>den': [122.91, 151.4],
  },

  // Suggested stops. drive = minutes from West Vail to the stop, then the stop to the airport.
  stops: [
    { id: 'odell-sloans', title: "Odell Brewing, Sloan's Lake", day: 'mon', place: "1625 Perry St, Denver, CO 80204", at: [39.7424, -105.0397], drive: [119.6, 38.0], monday: 'Opens at 11 AM on Mondays.', link: 'https://www.odellbrewing.com/locations/sloans-lake-brewhouse/' },
    { id: 'odell-fivepoints', title: 'Odell Brewing, Five Points', day: 'any', place: '2945 Larimer St, Denver, CO 80205', at: [39.7604, -104.9836], drive: [126.0, 33.4], monday: 'Opens at 2 PM on Mondays, too late before the flight.', link: 'https://www.odellbrewing.com/locations/fivepoints/' },
    { id: 'odell-fortcollins', title: 'Odell Brewing, Fort Collins', day: 'mon', place: '800 E Lincoln Ave, Fort Collins, CO 80524', at: [40.5895, -105.0633], drive: [186.3, 76.6], monday: 'Opens at noon on Mondays. Adds nearly 2 hours of driving.', link: 'https://www.odellbrewing.com/locations/fort-collins' },
  ],

  places: {
    den: { label: 'Denver airport', query: 'Denver International Airport', at: [39.8494, -104.6738] },
    base: { label: 'West Vail', query: 'West Vail, CO', at: [39.6295, -106.4185] },
    keystone: { label: 'Keystone', query: 'Keystone River Run Village, Keystone, CO', at: [39.6051, -105.9414] },
    vail: { label: 'Vail', query: 'Vail Village Parking Garage, Vail, CO', at: [39.6419, -106.3722] },
    copper: { label: 'Copper', query: 'Copper Mountain Resort, CO', at: [39.5014, -106.1561] },
  },

  // Points along the highways, only to give the map lines a sensible shape.
  shapes: (() => {
    const toFrisco = [[39.774, -104.846], [39.78, -104.99], [39.784, -105.11], [39.706, -105.27], [39.742, -105.52], [39.706, -105.7], [39.679, -105.91], [39.63, -106.07]];
    const toCopper = [...toFrisco, [39.5744, -106.0975], [39.54, -106.14]];
    const overThePass = [[39.503, -106.15], [39.53, -106.217], [39.61, -106.28]];
    const westward = [...overThePass, [39.6419, -106.3722]];
    return {
      'den>keystone': [...toFrisco, [39.627, -106.04]], 'den>copper': toCopper, 'den>vail': [...toCopper, ...overThePass], 'den>base': [...toCopper, ...westward],
      'keystone>base': [[39.627, -106.04], [39.6, -106.08], [39.5744, -106.0975], [39.54, -106.14], ...westward],
      'copper>base': westward, 'vail>base': [],
    };
  })(),

  transportLinks: [
    ['Airport shuttle', 'https://www.epicmountainexpress.com/'],
    ['Free Vail town bus', 'https://www.vail.gov/government/departments/transportation-services/bus-information'],
    ['Road conditions', 'https://www.cotrip.org'],
  ],
  // Tasks in the group's ClickUp list. Only members of the workspace can open them.
  tasks: [
    ['Lodging', 'https://app.clickup.com/t/1k5e7v6verm'],
    ['Lift tickets', 'https://app.clickup.com/t/1k5e7v6verj'],
    ['Car / transportation', 'https://app.clickup.com/t/1k5e7v6verk'],
  ],
};
