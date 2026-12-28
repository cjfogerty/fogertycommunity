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
    own: { label: 'My own gear, no rental', perDay: 0 },
  },

  items: { board: 'Snowboard', boots: 'Boots', helmet: 'Helmet', goggles: 'Goggles', accessories: 'Winter accessories' },
  itemChoices: ['Own', 'Rent', 'Buy'],

  lodging: {
    frisco: { label: 'Condo in Frisco or Dillon', cost: 600 },
    silverthorne: { label: 'Place in Silverthorne', cost: 550 },
    budget: { label: 'Budget shared rental', cost: 450 },
    resort: { label: 'Resort village', cost: 900 },
  },

  transport: {
    rental: { label: 'Share a rental car' },
    shuttle: { label: 'Airport shuttle, then the free bus' },
  },

  // Routing results from OSRM (OpenStreetMap roads), 2026-12-28: [miles, minutes] on clear roads.
  drives: {
    'den>keystone': [98.07, 127.4], 'keystone>base': [12.51, 21.4],
    'base>vail': [26.64, 33.5], 'vail>base': [27.93, 34.6],
    'base>copper': [7.78, 13.5], 'copper>base': [9.22, 14.2],
    'base>den': [95.08, 120.2],
  },

  // Suggested stops. drive = minutes for Frisco to the stop, then the stop to the airport.
  stops: [
    { id: 'odell-sloans', title: "Odell Brewing, Sloan's Lake", day: 'mon', place: "1625 Perry St, Denver, CO 80204", at: [39.7424, -105.0397], drive: [88.1, 38.3], monday: 'Opens at 11 AM on Mondays.', link: 'https://www.odellbrewing.com/locations/sloans-lake-brewhouse/' },
    { id: 'odell-fivepoints', title: 'Odell Brewing, Five Points', day: 'any', place: '2945 Larimer St, Denver, CO 80205', at: [39.7604, -104.9836], drive: [94.4, 33.1], monday: 'Opens at 2 PM on Mondays, too late before the flight.', link: 'https://www.odellbrewing.com/locations/fivepoints/' },
    { id: 'odell-fortcollins', title: 'Odell Brewing, Fort Collins', day: 'mon', place: '800 E Lincoln Ave, Fort Collins, CO 80524', at: [40.5895, -105.0633], drive: [156.2, 79.1], monday: 'Opens at noon on Mondays. Adds nearly 2 hours of driving.', link: 'https://www.odellbrewing.com/locations/fort-collins' },
  ],

  places: {
    den: { label: 'Denver airport', query: 'Denver International Airport', at: [39.8494, -104.6738] },
    base: { label: 'Frisco', query: 'Frisco, CO', at: [39.5744, -106.0975] },
    keystone: { label: 'Keystone', query: 'Keystone River Run Village, Keystone, CO', at: [39.6051, -105.9414] },
    vail: { label: 'Vail', query: 'Vail Village Parking Garage, Vail, CO', at: [39.6419, -106.3722] },
    copper: { label: 'Copper', query: 'Copper Mountain Resort, CO', at: [39.5014, -106.1561] },
  },

  // Points along the highways, only to give the map lines a sensible shape.
  shapes: {
    'den>base': [[39.774, -104.846], [39.78, -104.99], [39.784, -105.11], [39.706, -105.27], [39.742, -105.52], [39.706, -105.7], [39.679, -105.91], [39.63, -106.07]],
    'den>keystone': [[39.774, -104.846], [39.78, -104.99], [39.784, -105.11], [39.706, -105.27], [39.742, -105.52], [39.706, -105.7], [39.679, -105.91], [39.63, -106.07], [39.627, -106.04]],
    'base>keystone': [[39.6, -106.08], [39.627, -106.04]],
    'base>vail': [[39.503, -106.15], [39.53, -106.217], [39.61, -106.28]],
    'base>copper': [[39.54, -106.14]],
  },

  lodgingLinks: ['Frisco', 'Dillon', 'Silverthorne'].flatMap((town) => [
    [`Airbnb, ${town}`, `https://www.airbnb.com/s/${town}--CO--United-States/homes?checkin=2027-02-26&checkout=2027-03-01&adults=4`],
    [`Vacasa, ${town}`, `https://www.vacasa.com/usa/Colorado/${town}?arrival=2027-02-26&departure=2027-03-01&adults=4`],
  ]),
  transportLinks: [
    ['Airport shuttle', 'https://www.epicmountainexpress.com/'],
    ['Free local bus', 'https://www.summitcountyco.gov/services/transit_summit_stage/index.php'],
    ['Road conditions', 'https://www.cotrip.org'],
  ],
  // Tasks in the group's ClickUp list. Only members of the workspace can open them.
  tasks: [
    ['Lodging', 'https://app.clickup.com/t/1k5e7v6verm'],
    ['Lift tickets', 'https://app.clickup.com/t/1k5e7v6verj'],
    ['Car / transportation', 'https://app.clickup.com/t/1k5e7v6verk'],
  ],
};
