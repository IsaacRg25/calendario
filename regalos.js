// CONFIGURACIÓN DE LOS 24 DÍAS
// Tipos disponibles: 'video', 'photobooth', 'flappy', 'story', 'scratch', 'gift'

const REGALOS = [
  // DÍA 1: Hueco para tu vídeo de introducción
  {
    day: 1,
    type: 'video',
    emoji: '🎬',
    title: 'Un pequeño video introductorio al regalo...',
    subtitle: 'Un pequeño mensaje antes de abrir el resto de días',
    videoSrc: 'assets/intro.mp4', // <-- Pon aquí la ruta de tu vídeo cuando lo grabes
    fallbackText: 'Aquí irá tu vídeo de introducción (guarda el archivo como assets/intro.mp4).'
  },

  // DÍA 2: Fotomatón deslizante con 3 fotos y 2 vídeos
  {
    day: 2,
    type: 'photobooth',
    emoji: '📸',
    title: 'Nuestro Fotomatón',
    subtitle: 'Desliza para ver nuestros recuerdos (2 fotos y 3 vídeos, podría haber puesto mas pero me dió pereza ;p)',
    photos: [
      {
        type: 'image',
        src: 'assets/foto1.jpg',
        caption: 'eres una pegajosa cuando quieres... ✨'
      },
      {
        type: 'video',
        src: 'assets/video1.mp4',
        caption: 'el comienzo de mi vida como tik toker (siendo obligado) 🎥'
      },
      {
        type: 'image',
        src: 'assets/foto2.jpg',
        caption: 'divas ❤️'
      },
      {
        type: 'video',
        src: 'assets/video2.mp4',
        caption: 'rechazo el golpe y lo duplico a la siguiente persona -.-'
      },
      {
        type: 'image',
        src: 'assets/foto3.mp4',
        caption: 'un pequeño recordatorio de que aunque parezca que paso de ti, te tengo presente hasta jugando...'
      }
    ]
  },

  // DÍA 3: Flores con limpiapipas
  {
    day: 3,
    type: 'gift',
    emoji: '💐',
    title: 'Un intento de artista xd',
    subtitle: 'Hecho a mano especialmente para ti',
    text: 'Unas flores hechas con limpiapipas a duras penas, para que siempre tengas algo que haga que me recuerdes en pleno invierno parisino.',
    note: '🌷'
  },

  // DÍA 4: Cartas
  {
    day: 4,
    type: 'gift',
    emoji: '💌',
    title: 'Cartas para Ti',
    subtitle: 'Palabras guardadas en papel',
    text: 'ya sé que siempre te he dicho que no me gustan pero aun así hago el intento...',
    note: 'Léelas con calma y guárdalas donde más te guste.'
  },

  // DÍA 5: Juego estilo Flappy Bird con tu perro en coche
// DÍA 5: Juego estilo Flappy Bird con el perro de la bombona en coche
  {
    day: 5,
    type: 'flappy',
    emoji: '🐶',
    title: '¡Peligro al Volante por París!',
    subtitle: 'tienes que tocar la pantalla para saltar y esquivar obstáculos (¡cuidado con la bombona!)',
    dogCarImage: 'assets/perro-coche.png',
    crashMessage: ' El perrito acercó el mechero a la bombona al chocar... ¡Dale otra oportunidad y conduce mejor -_-!💥',
    winHint: '¡Toca la pantalla para conducir y evitar que explote la bombona!'
  },
  // DÍA 6: Historia con fotos (pendiente de que me cuentes de qué trata)
  // DÍA 6: Historia retro de intriga en el piso
  {
    day: 6,
    type: 'story',
    emoji: '📓',
    title: 'La Venganza de la Croqueta',
    subtitle: 'Una historia retro de sospechas y justicia',
    chapters: [
      {
        scene: 'desconfianza',
        text: 'Desde el primer día, la croqueta desconfiaba muchísimo de sus tres compañeras de piso cucarachas. Su novio ratón intentaba calmarla diciéndole que solo eran manías suyas...'
      },
      {
        scene: 'ordenador',
        text: '...hasta que una noche, echando un vistazo al ordenador, la croqueta descubrió el terrible plan secreto que tramaban las cucarachas.'
      },
      {
        scene: 'deathnote',
        text: 'No había tiempo que perder. Con mirada fría y decidida, la croqueta sacó su libreta negra y empezó a apuntar sus nombres en la Death Note.'
      },
      {
        scene: 'final',
        text: 'Al día siguiente, las tres cucarachas yacían boca arriba... aunque antes de caer dejaron el congelador abierto de par en par derritiéndolo todo.'
      }
    ]
  },

  // DÍAS 7 y 8 (Pendientes)
  {
    day: 7,
    type: 'gift',
    emoji: '✨',
    title: 'Sorpresa del Día 7',
    subtitle: 'Próximamente...',
    text: 'Casilla reservada para el siguiente regalo que elijamos.',
    note: 'Aún por definir.'
  },
  {
    day: 8,
    type: 'gift',
    emoji: '🕯️',
    title: 'Sorpresa del Día 8',
    subtitle: 'Próximamente...',
    text: 'Casilla reservada para el siguiente regalo que elijamos.',
    note: 'Aún por definir.'
  },

  // DÍA 9: Figuritas de ganchillo
  {
    day: 9,
    type: 'gift',
    emoji: '🧶',
    title: 'Figuritas de Ganchillo',
    subtitle: 'Puntada a puntada',
    text: 'Unas pequeñas figuritas tejidas a ganchillo con muchísimo cariño. ¡Ya tienes nuevos compañeros de estantería!',
    note: '¡Hora de descubrir qué personajillos son!'
  },

  // DÍA 10: Rasca y Gana -> Viaje a París
  {
    day: 10,
    type: 'scratch',
    emoji: '🗼',
    title: '¡Sorpresa Especial!',
    subtitle: 'Rasca con el dedo sobre la tarjeta dorada',
    prizeEmoji: '✈️🗼',
    prizeTitle: '¡Nos vamos a París!',
    prizeText: 'Vale por un viaje juntos a París para ver las luces, pasear por el Sena y vivir nuestra propia aventura.'
  },

  // DÍA 11: Personaje de croqueta
  // DÍA 11: Personaje interactivo de croqueta parisina
  {
    day: 11,
    type: 'croqueta-character',
    emoji: '🥟',
    title: '¡Tu Personaje Croqueta!',
    subtitle: 'Toca sobre la croqueta para interactuar con ella',
    text: 'Crujiente por fuera, tierna por dentro y con boina parisina. ¡Tócala para ver qué hace!',
    phrases: [
      '¡Bonjour! Soy tu croqueta oficial de París 🥐✨',
      '¡Qué alegría verte por aquí! ❤️',
      'Crujiente por fuera, puro amor por dentro 💛',
      '¿Nos damos un paseo por el Sena? 🗼',
      '¡Je t’aime mucho! 💕'
    ]
  },

  // DÍA 12: Figuritas con limpiapipas
  {
    day: 12,
    type: 'gift',
    emoji: '🎨',
    title: 'Figuritas con Limpiapipas',
    subtitle: 'Arte retorcido con mucho estilo',
    text: 'Más creaciones hechas a mano con limpiapipas para ampliar tu colección especial de este Adviento.',
    note: '¡Mira bien todos los detalles!'
  },

  // DÍAS 13 al 24 (Huecos listos para cuando me digas el resto)
  ...Array.from({ length: 12 }, (_, idx) => {
    const dayNum = idx + 13;
    return {
      day: dayNum,
      type: 'gift',
      emoji: dayNum === 24 ? '🎅' : '🎁',
      title: dayNum === 24 ? 'Gran Final de Nochebuena' : `Sorpresa del Día ${dayNum}`,
      subtitle: 'Reservado',
      text: 'Este hueco está listo para cuando me digas qué regalo quieres poner aquí.',
      note: 'Por definir.'
    };
  })
];