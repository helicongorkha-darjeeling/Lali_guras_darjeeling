// Everything on the site that the owner might want to change lives here.
// Edit, save, push: the site updates.

export const SITE = {
  name: 'Lali Guras',
  nameNe: 'लालीगुराँस',
  tagline: 'Coffee, quick bites and hearty plates on N.C. Goenka Road, in the middle of Chauk Bazaar.',

  phone: '+917478028706',
  phoneDisplay: '+91 74780 28706',
  whatsapp: '917478028706',
  whatsappText: 'Hi Lali Guras! ',
  whatsappIdeaText: 'Hi Lali Guras! My favourite new-look idea is: ',

  address: 'N.C. Goenka Road, Chauk Bazaar, Darjeeling, West Bengal 734101',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Lali+Guras+Darjeeling&query_place_id=ChIJP0nNmPUv5DkRRXEYFforGbI',
  mapsEmbed: 'https://maps.google.com/maps?q=Lali%20Guras%2C%20N.C.%20Goenka%20Rd%2C%20Chauk%20Bazaar%2C%20Darjeeling&z=17&output=embed',

  // What his Google listing says about the place.
  facts: ['Dine in or take away', 'Coffee, quick bites and small plates', 'Casual, and good for groups and kids'],

  // From the menu board at the door. Add prices when he confirms them, e.g. price: '₹140'.
  menuNote: 'From the board at the door. Ask what\'s on today, and for prices.',
  menu: [
    { category: 'Rice and roti', items: [
      { name: 'Veg rice', veg: true }, { name: 'Chicken rice', veg: false }, { name: 'Mutton rice', veg: false },
      { name: 'Fish rice', veg: false }, { name: 'Laccha paratha', veg: true }, { name: 'Alu paratha', veg: true },
      { name: 'Puri sabji', veg: true }, { name: 'Roti sabji', veg: true },
    ] },
    { category: 'Chilly and curry', items: [
      { name: 'Chicken chilly', veg: false }, { name: 'Mutton chilly', veg: false }, { name: 'Paneer chilly', veg: true },
      { name: 'Chicken curry', veg: false }, { name: 'Mutton curry', veg: false }, { name: 'Fish curry', veg: false },
      { name: 'Paneer butter masala', veg: true },
    ] },
    { category: 'Quick bites', items: [
      { name: 'French fries', veg: true }, { name: 'Nuggets', veg: false }, { name: 'Fried fish', veg: false },
      { name: 'Alu dum', veg: true }, { name: 'Chana', veg: true }, { name: 'Mixed salad', veg: true },
      { name: 'Maggi or Wai Wai', veg: true },
    ] },
    { category: 'Tea and coffee', items: [
      { name: 'Coffee' }, { name: 'Milk tea' }, { name: 'Black tea' }, { name: 'Green tea' }, { name: 'Cold drinks' },
    ] },
  ],

  // Real photos of the place, shown straight from his Google Maps listing with each photographer
  // credited (Google allows this through its Places API). Paste a Google Maps API key here to turn them on.
  googleMapsKey: '',
  placeId: 'ChIJP0nNmPUv5DkRRXEYFforGbI',

  // Photos go in /img/photos/. Example: { src: '/img/photos/front.webp', alt: 'Lali Guras at night', w: 1200, h: 1500 }
  gallery: [],

  // The homestay. Each id is a room built in 3D (js/realroom.js). The colours draw a picture of the room
  // on phones that can't show 3D; a photo: 'img/photos/pink-room.jpg' replaces that picture.
  roomsIntro: 'Lali Guras also has a small homestay, connected to the café near N.C. Goenka Road: bright rooms, each in its own colour, a shared lounge, and food just steps away.',
  rooms: [
    { id: 'pink', name: 'Pink room', note: 'Pink walls and a sunny yellow quilt', wall: '#E8679E', curtain: '#F7A8C8', quilt: '#F2C230', pillow: '#2F55B8' },
    { id: 'blue', name: 'Blue room', note: 'Blue walls and red cushions', wall: '#3F78D0', curtain: '#9CCAF2', quilt: '#F1EEF4', pillow: '#C8202F' },
    { id: 'green', name: 'Green room', note: 'Green walls and pink curtains', wall: '#9CC25A', curtain: '#E8679E', quilt: '#D9413A', pillow: '#C8202F' },
    { id: 'cream', name: 'Cream room', note: 'Blue curtains and a patterned rug', wall: '#EDE1CC', curtain: '#4FA3E0', quilt: '#D8285A', pillow: '#C8202F' },
    { id: 'lounge', name: 'Lounge', note: 'Purple walls, a big sofa and an arched mirror' },
  ],

  // The public "new look" ideas. The ids match spots in the 3D room, so keep them.
  ideas: [
    { id: 'lanterns', title: 'Lantern light', text: 'Warm paper lanterns over every table, so the purple room glows gold on cold evenings.' },
    { id: 'mural', title: 'The rhododendron wall', text: 'A hand-painted mural of red lali guras and the Kanchenjunga skyline, made for photos.' },
    { id: 'counter', title: 'Window counter', text: 'A long counter with stools at the window, for solo dinners and watching the street.' },
    { id: 'cozy', title: 'The cozy corner', text: 'A cushioned bench in Dhaka-print fabric, with wool blankets for winter nights.' },
    { id: 'board', title: "Today's board", text: "A chalkboard of today's specials, written up fresh every morning." },
    { id: 'sign', title: 'A sign that glows', text: 'A warm neon sign in the window, so people walking up the road can spot Lali Guras from far off.' },
  ],
};
