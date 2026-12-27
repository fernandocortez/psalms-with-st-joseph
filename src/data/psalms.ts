import type { Locale, PsalmNumber } from '../types.ts';

export interface PsalmVerse {
  number: number;
  lines: string[];
}

export interface LocalizedPsalm {
  title: string;
  slotLabel: string;
  notificationBody: string;
  sourceUrl?: string;
  verses: PsalmVerse[];
}

export interface PsalmDefinition {
  number: PsalmNumber;
  defaultTime: string;
  content: Record<Locale, LocalizedPsalm>;
}

export const PSALM_ORDER: readonly PsalmNumber[] = [127, 23, 121, 51];

export const PSALMS: Record<PsalmNumber, PsalmDefinition> = {
  127: {
    number: 127,
    defaultTime: '09:00',
    content: {
      en: {
        title: 'Psalm 127',
        slotLabel: 'To read at 9am',
        notificationBody: 'Time to read Psalm 127.',
        sourceUrl: 'https://bible.usccb.org/bible/psalms/127',
        verses: [
          {
            number: 1,
            lines: [
              '[Paste English USCCB NABRE text for Psalm 127 from https://bible.usccb.org/bible/psalms/127]',
            ],
          },
        ],
      },
      es: {
        title: 'Salmo 127',
        slotLabel: 'Para leer a las 9am',
        notificationBody: 'Si el Señor no edifica la casa, en vano trabajan los albañiles.',
        verses: [
          {
            number: 1,
            lines: [
              'Si el Señor no edifica la casa,',
              'en vano trabajan los albañiles;',
              'si el Señor no custodia la ciudad',
              'en vano vigila el centinela.',
            ],
          },
          {
            number: 2,
            lines: [
              'Es inútil que ustedes madruguen;',
              'es inútil que velen hasta muy tarde',
              'y se desvivan por ganar el pan:',
              '¡Dios lo da a sus amigos mientras duermen!',
            ],
          },
          {
            number: 3,
            lines: [
              'Los hijos son un regalo del Señor,',
              'el fruto del vientre es una recompensa;',
            ],
          },
          {
            number: 4,
            lines: [
              'como flechas en la mano de un guerrero',
              'son los hijos de la juventud.',
            ],
          },
          {
            number: 5,
            lines: [
              '¡Feliz el hombre que llena con ellos su aljaba!',
              'No será humillado al discutir con sus enemigos',
              'en la puerta de la ciudad.',
            ],
          },
        ],
      },
    },
  },
  23: {
    number: 23,
    defaultTime: '12:00',
    content: {
      en: {
        title: 'Psalm 23',
        slotLabel: 'To read at noon',
        notificationBody: 'Time to read Psalm 23.',
        sourceUrl: 'https://bible.usccb.org/bible/psalms/23',
        verses: [
          {
            number: 1,
            lines: [
              '[Paste English USCCB NABRE text for Psalm 23 from https://bible.usccb.org/bible/psalms/23]',
            ],
          },
        ],
      },
      es: {
        title: 'Salmo 23',
        slotLabel: 'Para leer al mediodía',
        notificationBody: 'El Señor es mi pastor, nada me puede faltar.',
        verses: [
          {
            number: 1,
            lines: ['El Señor es mi pastor,', 'nada me puede faltar.'],
          },
          {
            number: 2,
            lines: [
              'El me hace descansar en verdes praderas,',
              'me conduce a las aguas tranquilas',
            ],
          },
          {
            number: 3,
            lines: [
              'y repara mis fuerzas;',
              'me guía por el recto sendero,',
              'por amor de su Nombre.',
            ],
          },
          {
            number: 4,
            lines: [
              'Aunque cruce por oscuras quebradas,',
              'no temeré ningún mal,',
              'porque tú estás conmigo:',
              'tu vara y tu bastón me infunden confianza.',
            ],
          },
          {
            number: 5,
            lines: [
              'Tú preparas ante mí una mesa,',
              'frente a mis enemigos;',
              'unges con óleo mi cabeza',
              'y mi copa rebosa.',
            ],
          },
          {
            number: 6,
            lines: [
              'Tu bondad y tu gracia me acompañan',
              'a lo largo de mi vida;',
              'y habitaré en la Casa del Señor,',
              'por muy largo tiempo.',
            ],
          },
        ],
      },
    },
  },
  121: {
    number: 121,
    defaultTime: '15:00',
    content: {
      en: {
        title: 'Psalm 121',
        slotLabel: 'To read at 3pm',
        notificationBody: 'Time to read Psalm 121.',
        sourceUrl: 'https://bible.usccb.org/bible/psalms/121',
        verses: [
          {
            number: 1,
            lines: [
              '[Paste English USCCB NABRE text for Psalm 121 from https://bible.usccb.org/bible/psalms/121]',
            ],
          },
        ],
      },
      es: {
        title: 'Salmo 121',
        slotLabel: 'Para leer a las 3pm',
        notificationBody: 'Levanto mis ojos a las montañas: ¿de dónde me vendrá la ayuda?',
        verses: [
          {
            number: 1,
            lines: [
              'Levanto mis ojos a las montañas:',
              '¿de dónde me vendrá la ayuda?',
            ],
          },
          {
            number: 2,
            lines: [
              'La ayuda me viene del Señor,',
              'que hizo el cielo y la tierra.',
            ],
          },
          {
            number: 3,
            lines: [
              'El no dejará que resbale tu pie:',
              '¡tu guardián no duerme!',
            ],
          },
          {
            number: 4,
            lines: ['No, no duerme ni dormita', 'el guardián de Israel.'],
          },
          {
            number: 5,
            lines: [
              'El Señor es tu guardián,',
              'es la sombra protectora a tu derecha:',
            ],
          },
          {
            number: 6,
            lines: ['de día, no te dañará el sol,', 'ni la luna de noche.'],
          },
          {
            number: 7,
            lines: ['El Señor te protegerá de todo mal', 'y cuidará tu vida.'],
          },
          {
            number: 8,
            lines: [
              'El te protegerá en la partida y el regreso,',
              'ahora y para siempre.',
            ],
          },
        ],
      },
    },
  },
  51: {
    number: 51,
    defaultTime: '21:00',
    content: {
      en: {
        title: 'Psalm 51',
        slotLabel: 'To read before going to sleep',
        notificationBody: 'Time to read Psalm 51.',
        sourceUrl: 'https://bible.usccb.org/bible/psalms/51',
        verses: [
          {
            number: 1,
            lines: [
              '[Paste English USCCB NABRE text for Psalm 51 from https://bible.usccb.org/bible/psalms/51]',
            ],
          },
        ],
      },
      es: {
        title: 'Salmo 51',
        slotLabel: 'Para leer antes de ir a dormir',
        notificationBody: '¡Ten piedad de mí, oh Dios, por tu bondad!',
        verses: [
          {
            number: 1,
            lines: [
              '¡Ten piedad de mí, oh Dios, por tu bondad,',
              'por tu gran compasión, borra mis faltas!',
            ],
          },
          {
            number: 2,
            lines: [
              '¡Lávame totalmente de mi culpa',
              'y purifícame de mi pecado!',
            ],
          },
          {
            number: 3,
            lines: [
              'Porque yo reconozco mis faltas',
              'y mi pecado está siempre ante mí.',
            ],
          },
          {
            number: 4,
            lines: [
              'Contra ti, contra ti solo pequé',
              'e hice lo que es malo a tus ojos.',
              'Por eso, será justa tu sentencia',
              'y tu juicio será irreprochable;',
            ],
          },
          {
            number: 5,
            lines: [
              'yo soy culpable desde que nací;',
              'pecador me concibió mi madre.',
            ],
          },
          {
            number: 6,
            lines: [
              'Tú amas la sinceridad del corazón',
              'y me enseñas la sabiduría en mi interior.',
            ],
          },
          {
            number: 7,
            lines: [
              'Purifícame con el hisopo y quedaré limpio;',
              'lávame, y quedaré más blanco que la nieve.',
            ],
          },
          {
            number: 8,
            lines: [
              'Anúnciame el gozo y la alegría:',
              'que se alegren los huesos quebrantados.',
            ],
          },
          {
            number: 9,
            lines: [
              'Aparta tu vista de mis pecados',
              'y borra todas mis culpas.',
            ],
          },
          {
            number: 10,
            lines: [
              'Crea en mí, Dios mío, un corazón puro,',
              'y renueva la firmeza de mi espíritu.',
            ],
          },
          {
            number: 11,
            lines: [
              'No me arrojes lejos de tu presencia',
              'ni retires de mí tu santo espíritu.',
            ],
          },
          {
            number: 12,
            lines: [
              'Devuélveme la alegría de tu salvación,',
              'que tu espíritu generoso me sostenga:',
            ],
          },
          {
            number: 13,
            lines: [
              'yo enseñaré tu camino a los impíos',
              'y los pecadores volverán a ti.',
            ],
          },
          {
            number: 14,
            lines: [
              '¡Líbrame de la muerte, Dios, salvador mío,',
              'y mi lengua anunciará tu justicia!',
            ],
          },
          {
            number: 15,
            lines: [
              'Abre mis labios, Señor,',
              'y mi boca proclamará tu alabanza.',
            ],
          },
          {
            number: 16,
            lines: [
              'Los sacrificios no te satisfacen;',
              'si ofrezco un holocausto, no lo aceptas:',
            ],
          },
          {
            number: 17,
            lines: [
              'mi sacrificio es un espíritu contrito,',
              'tú no desprecias el corazón contrito y humillado.',
            ],
          },
          {
            number: 18,
            lines: [
              'Trata bien a Sión por tu bondad;',
              'reconstruye los muros de Jerusalén,',
            ],
          },
          {
            number: 19,
            lines: [
              'Entonces aceptarás los sacrificios rituales',
              '–las oblaciones y los holocaustos–',
              'y se ofrecerán novillos en tu altar.',
            ],
          },
        ],
      },
    },
  },
};

export function isValidPsalmNumber(value: number): value is PsalmNumber {
  return value === 127 || value === 23 || value === 121 || value === 51;
}
