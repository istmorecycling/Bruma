import type { PracticalTip } from '../types';

export const PRACTICAL_TIPS: PracticalTip[] = [
  {
    id: 'tip-ocular-preservative-free',
    category: 'ocular',
    title: 'Prioriza lágrimas artificiales sin conservantes',
    summary:
      'Cuando necesitas aplicar gotas más de 4 veces al día, las fórmulas sin conservantes en monodosis o envase multidosis estéril cuidan la superficie ocular y evitan irritación acumulada.',
    steps: [
      'Aplica una gota antes de que aparezca la sensación de arenilla, no solo cuando ya arde.',
      'Mantén el frasco en un lugar fresco para obtener un ligero efecto calmante al instante.',
      'Pregunta a tu oftalmólogo si conviene añadir un gel o pomada lubricante antes de dormir.',
    ],
    frequency: 'Cada 2 a 4 horas',
    whenToConsult: 'Si notas visión borrosa persistente, dolor intenso o secreción espesa.',
  },
  {
    id: 'tip-ocular-20-20-20',
    category: 'ocular',
    title: 'Aplica la regla 20-20-20 frente a pantallas',
    summary:
      'Al leer o mirar el ordenador reducimos el parpadeo hasta la mitad. Hacer micropausas regulares permite renovar la película lagrimal y aliviar la fatiga visual.',
    steps: [
      'Cada 20 minutos, desvía la mirada hacia un objeto situado a unos 6 metros.',
      'Mantén la vista relajada durante 20 segundos y realiza 5 parpadeos lentos y completos.',
      'Coloca la parte superior de la pantalla ligeramente por debajo de la altura de tus ojos.',
    ],
    frequency: 'Cada 20 min de pantalla',
  },
  {
    id: 'tip-ocular-warm-compress',
    category: 'ocular',
    title: 'Compresas tibias para el cuidado de los párpados',
    summary:
      'El calor suave ayuda a fluidificar la secreción natural de las glándulas de Meibomio, haciendo que tus lágrimas se evaporen más despacio durante la jornada.',
    steps: [
      'Humedece un paño limpio de algodón en agua tibia (nunca muy caliente).',
      'Apóyalo suavemente sobre los párpados cerrados entre 5 y 8 minutos.',
      'Al retirar, masajea con suavidad el borde del párpado o realiza tu higiene palpebral habitual.',
    ],
    frequency: '1 vez al día',
  },
  {
    id: 'tip-ocular-wraparound',
    category: 'ocular',
    title: 'Protección frente al viento y el aire acondicionado',
    summary:
      'Las corrientes de aire en exteriores, coches o aviones aceleran la evaporación ocular. Las gafas envolventes actúan como un escudo discreto de humedad.',
    steps: [
      'Usa gafas de sol con protección UV y laterales amplios los días ventosos.',
      'En el coche o la oficina, orienta las rejillas de aire lejos del rostro.',
      'Evita dormir bajo ventiladores de techo o corrientes directas de aire.',
    ],
    frequency: 'Uso continuo exterior',
  },
  {
    id: 'tip-oral-small-sips',
    category: 'oral',
    title: 'Sorbos pequeños y frecuentes en lugar de grandes tragos',
    summary:
      'Beber mucha agua de golpe solo hidrata unos segundos. Dosificar pequeños sorbos constantes mantiene la mucosa bucal cómoda durante más tiempo.',
    steps: [
      'Lleva siempre una botella pequeña reutilizable contigo y da un sorbo cada 15 a 20 minutos.',
      'Acompaña las comidas secas con pequeños sorbos de agua a temperatura ambiente.',
      'Deja un vaso cubierto en la mesilla para los despertares nocturnos.',
    ],
    frequency: 'Cada 15 a 30 min',
  },
  {
    id: 'tip-oral-xylitol',
    category: 'oral',
    title: 'Estimulación suave con xilitol sin azúcar',
    summary:
      'Los chicles o caramelos sin azúcar con xilitol estimulan la saliva residual y ayudan a reducir la aparición de caries asociada a la boca seca.',
    steps: [
      'Elige productos sin azúcar, sin ácidos cítricos fuertes y preferiblemente con xilitol.',
      'Utilízalos entre comidas o durante charlas prolongadas si aún conservas secreción salival.',
      'Evita los caramelos ácidos muy fuertes si tienes sensibilidad o llagas en la boca.',
    ],
    frequency: 'Según necesidad',
  },
  {
    id: 'tip-oral-gel-night',
    category: 'oral',
    title: 'Gel o spray sustituto salival antes de acostarte',
    summary:
      'Durante el sueño disminuye la producción natural de saliva. Una capa ligera de gel humectante antes de dormir reduce el despertar por sequedad en la garganta.',
    steps: [
      'Después de cepillarte, aplica el sustituto salival en gel sobre encías, lengua y mejillas.',
      'Acompaña con un bálsamo labial sencillo sin fragancias ni mentol.',
      'Evita enjuagues bucales con alcohol, ya que resecan aún más la mucosa.',
    ],
    frequency: 'Noche y mañana',
    whenToConsult: 'Si aparecen placas blancas, ardor bucal continuo o caries frecuentes.',
  },
  {
    id: 'tip-oral-hygiene',
    category: 'oral',
    title: 'Cuidado dental preventivo y suave',
    summary:
      'La falta de saliva aumenta el riesgo de caries y sensibilidad en las encías. Una rutina delicada y revisiones odontológicas periódicas marcan gran diferencia.',
    steps: [
      'Utiliza cepillo de cerdas suaves y pasta dental con flúor sin laurilsulfato sódico si te escuece.',
      'Mantén una buena limpieza interdental diaria tras la cena.',
      'Programa revisiones con tu dentista cada 4 a 6 meses informando tu diagnóstico de Sjögren.',
    ],
    frequency: '2 a 3 veces al día',
  },
  {
    id: 'tip-fatigue-pacing',
    category: 'fatigue',
    title: 'Dosificación de energía (técnica del ritmo suave)',
    summary:
      'La fatiga del síndrome de Sjögren no es simple cansancio. Alternar bloques breves de actividad con descansos planificados evita los picos de agotamiento.',
    steps: [
      'Agrupa las tareas que más concentración requieren en tu franja del día con más energía.',
      'Descansa 10 minutos antes de llegar al límite físico, no solo cuando ya no puedes seguir.',
      'Si el dolor articular aumenta al día siguiente, ajusta la carga sin culpa.',
    ],
    frequency: 'Planificación diaria',
  },
  {
    id: 'tip-fatigue-morning-stiffness',
    category: 'fatigue',
    title: 'Calor suave y movilidad matutina para las articulaciones',
    summary:
      'La rigidez articular al despertar suele mejorar con temperatura tibia y movimientos suaves sin impacto que preparan las articulaciones sin forzarlas.',
    steps: [
      'Una ducha tibia o bolsa térmica durante 10 minutos ayuda a soltar manos, hombros o rodillas.',
      'Realiza círculos lentos de muñecas, tobillos y cuello antes de empezar tus actividades.',
      'Camina a ritmo cómodo o practica estiramientos suaves los días de molestia leve.',
    ],
    frequency: 'Por la mañana',
    whenToConsult: 'Si alguna articulación se hincha visiblemente, enrojece o duele de forma aguda.',
  },
  {
    id: 'tip-env-humidifier',
    category: 'environment',
    title: 'Mantén la humedad del hogar entre 40 % y 50 %',
    summary:
      'La calefacción en invierno y la refrigeración en verano secan el aire interior. Un humidificador limpio cerca de tu escritorio o dormitorio reduce la irritación ocular y nasal.',
    steps: [
      'Controla la humedad relativa con un pequeño higrómetro doméstico (ideal: 40 %–50 %).',
      'Vacía, seca y limpia el depósito del humidificador según el fabricante para evitar moho.',
      'Usa agua destilada o filtrada si el agua de tu zona tiene mucha cal.',
    ],
    frequency: 'Durante descanso o trabajo',
  },
  {
    id: 'tip-env-consultation-prep',
    category: 'environment',
    title: 'Prepara tu consulta de reumatología con datos reales',
    summary:
      'Es difícil recordar cómo estuviste hace tres semanas. Llevar tu promedio de síntomas y desencadenantes facilita ajustar tratamientos con tu médico.',
    steps: [
      'Exporta tu CSV o imprime el resumen de evolución temporal el día previo a tu visita.',
      'Anota si algún brote coincidió con viajes, cambios de medicación o infecciones.',
      'Lleva una lista breve de las 3 dudas más importantes que quieres resolver en consulta.',
    ],
    frequency: 'Antes de cada consulta',
  },
];

export const TIP_CATEGORY_LABELS: Record<PracticalTip['category'], string> = {
  ocular: 'Cuidado ocular',
  oral: 'Cuidado bucal',
  fatigue: 'Fatiga y articulaciones',
  environment: 'Entorno y hábitos',
};
