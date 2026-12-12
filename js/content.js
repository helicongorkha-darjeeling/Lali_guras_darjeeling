// Everything on the site that the owner might want to change lives here.
// Edit, save, push: the site updates.

export const SITE = {
  name: 'Lali Guras',
  nameNe: 'लालीगुराँस',
  tagline: 'Hot food and warm lights on N.C. Goenka Road, open late into the Darjeeling night.',

  phone: '+917478028706',
  phoneDisplay: '+91 74780 28706',
  whatsapp: '917478028706',
  whatsappText: 'Hi Lali Guras! ',
  whatsappIdeaText: 'Hi Lali Guras! My favourite new-look idea is: ',

  address: 'N.C. Goenka Road, Chauk Bazaar, Darjeeling, West Bengal 734101',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Lali+Guras+Darjeeling&query_place_id=ChIJP0nNmPUv5DkRRXEYFforGbI',
  mapsEmbed: 'https://maps.google.com/maps?q=Lali%20Guras%2C%20N.C.%20Goenka%20Rd%2C%20Chauk%20Bazaar%2C%20Darjeeling&z=17&output=embed',

  hoursLabel: 'Open till late',
  hoursNote: "Call ahead to check tonight's closing time.",

  // Filled in from photos of the menu card. Example:
  // { category: 'Soups', items: [ { name: 'Chicken thukpa', price: '₹140', veg: false } ] }
  menu: [],

  // Photos go in /img/photos/. Example: { src: '/img/photos/front.webp', alt: 'Lali Guras at night', w: 1200, h: 1500 }
  gallery: [],

  // The public "new look" ideas. The ids match spots in the 3D room, so keep them.
  ideas: [
    { id: 'lanterns', title: 'Lantern light', text: 'Warm paper lanterns over every table, so the room glows gold on cold nights.' },
    { id: 'mural', title: 'The rhododendron wall', text: 'A hand-painted mural of red lali guras and the Kanchenjunga skyline, made for photos.' },
    { id: 'counter', title: 'Window counter', text: 'A long counter with stools at the window, for solo dinners and watching the street.' },
    { id: 'cozy', title: 'The cozy corner', text: 'A cushioned bench in Dhaka-print fabric, with wool blankets for winter nights.' },
    { id: 'board', title: 'Night-owl board', text: "A chalkboard of tonight's late plates, written up every evening." },
    { id: 'sign', title: 'A sign that glows', text: 'A warm neon sign in the window, so people walking home late can spot Lali Guras from down the road.' },
  ],
};
