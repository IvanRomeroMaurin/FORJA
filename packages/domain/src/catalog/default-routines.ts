import { DEFAULT_EXERCISES_CATALOG } from './default-exercises';

export interface SeedRoutineExerciseDefinition {
  id: string;
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  notes: string | null;
}

export interface SeedRoutineDayDefinition {
  id: string;
  name: string;
  orderIndex: number;
  exercises: readonly SeedRoutineExerciseDefinition[];
}

export interface SeedRoutineTemplateDefinition {
  id: string;
  slug: string;
  name: string;
  description: string;
  days: readonly SeedRoutineDayDefinition[];
}

const EXERCISE_ID_BY_SLUG = new Map(DEFAULT_EXERCISES_CATALOG.map((item) => [item.slug, item.id]));

function ex(slug: string): string {
  const id = EXERCISE_ID_BY_SLUG.get(slug);
  if (!id) {
    throw new Error(`Slug de ejercicio no encontrado en catálogo base: ${slug}`);
  }
  return id;
}

/**
 * 3 plantillas clásicas prearmadas (Push/Pull/Legs, Torso/Pierna y Full Body)
 * compartidas entre PostgreSQL y SQLite con UUIDs estables para clonación offline.
 */
export const DEFAULT_ROUTINE_TEMPLATES: readonly SeedRoutineTemplateDefinition[] = [
  {
    id: '01951000-0001-7000-8000-000000000001',
    slug: 'push-pull-legs',
    name: 'Push / Pull / Legs',
    description: 'División clásica de 3 días (Empuje, Tirón y Piernas) enfocada en hipertrofia.',
    days: [
      {
        id: '01951000-0001-7000-8000-000000000101',
        name: 'Día 1: Empuje (Pecho, Hombros y Tríceps)',
        orderIndex: 0,
        exercises: [
          {
            id: '01951000-0001-7000-8000-000000010101',
            exerciseId: ex('press-banca-plano-barra'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010102',
            exerciseId: ex('press-banca-inclinado-mancuernas'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010103',
            exerciseId: ex('press-hombros-mancuernas-sentado'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010104',
            exerciseId: ex('elevaciones-laterales-mancuernas'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010105',
            exerciseId: ex('extension-triceps-polea-cuerda'),
            orderIndex: 4,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0001-7000-8000-000000000102',
        name: 'Día 2: Tirón (Espalda y Bíceps)',
        orderIndex: 1,
        exercises: [
          {
            id: '01951000-0001-7000-8000-000000010201',
            exerciseId: ex('jalon-pecho-polea-alta'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010202',
            exerciseId: ex('remo-barra-inclinado'),
            orderIndex: 1,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 10,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010203',
            exerciseId: ex('face-pull-polea'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010204',
            exerciseId: ex('curl-biceps-barra'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 75,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010205',
            exerciseId: ex('curl-martillo-mancuernas'),
            orderIndex: 4,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0001-7000-8000-000000000103',
        name: 'Día 3: Piernas y Core',
        orderIndex: 2,
        exercises: [
          {
            id: '01951000-0001-7000-8000-000000010301',
            exerciseId: ex('sentadilla-trasera-barra'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 150,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010302',
            exerciseId: ex('peso-muerto-rumano-barra'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010303',
            exerciseId: ex('prensa-piernas-45'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010304',
            exerciseId: ex('curl-femoral-sentado-maquina'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 15,
            restSeconds: 75,
            notes: null,
          },
          {
            id: '01951000-0001-7000-8000-000000010305',
            exerciseId: ex('elevacion-talones-pie-maquina'),
            orderIndex: 4,
            targetSets: 4,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
    ],
  },
  {
    id: '01951000-0002-7000-8000-000000000001',
    slug: 'torso-pierna',
    name: 'Torso / Pierna (4 días)',
    description:
      'Frecuencia 2 semanal equilibrando fuerza e hipertrofia en tren superior e inferior.',
    days: [
      {
        id: '01951000-0002-7000-8000-000000000201',
        name: 'Día 1: Torso A',
        orderIndex: 0,
        exercises: [
          {
            id: '01951000-0002-7000-8000-000000020101',
            exerciseId: ex('press-banca-plano-barra'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020102',
            exerciseId: ex('remo-barra-inclinado'),
            orderIndex: 1,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020103',
            exerciseId: ex('press-militar-barra-pie'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020104',
            exerciseId: ex('jalon-pecho-polea-alta'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0002-7000-8000-000000000202',
        name: 'Día 2: Pierna A',
        orderIndex: 1,
        exercises: [
          {
            id: '01951000-0002-7000-8000-000000020201',
            exerciseId: ex('sentadilla-trasera-barra'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 150,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020202',
            exerciseId: ex('peso-muerto-rumano-barra'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020203',
            exerciseId: ex('extension-cuadriceps-maquina'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020204',
            exerciseId: ex('crunch-polea-alta'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0002-7000-8000-000000000203',
        name: 'Día 3: Torso B',
        orderIndex: 2,
        exercises: [
          {
            id: '01951000-0002-7000-8000-000000020301',
            exerciseId: ex('press-banca-inclinado-mancuernas'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020302',
            exerciseId: ex('remo-sentado-polea-baja'),
            orderIndex: 1,
            targetSets: 4,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020303',
            exerciseId: ex('elevaciones-laterales-polea'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020304',
            exerciseId: ex('curl-biceps-mancuernas-alterno'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 60,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020305',
            exerciseId: ex('extension-triceps-sobre-cabeza-polea'),
            orderIndex: 4,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0002-7000-8000-000000000204',
        name: 'Día 4: Pierna B',
        orderIndex: 3,
        exercises: [
          {
            id: '01951000-0002-7000-8000-000000020401',
            exerciseId: ex('hip-thrust-barra'),
            orderIndex: 0,
            targetSets: 4,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020402',
            exerciseId: ex('sentadilla-bulgara-mancuernas'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020403',
            exerciseId: ex('curl-femoral-acostado-maquina'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 75,
            notes: null,
          },
          {
            id: '01951000-0002-7000-8000-000000020404',
            exerciseId: ex('elevacion-talones-sentado-maquina'),
            orderIndex: 3,
            targetSets: 4,
            targetRepsMin: 12,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
    ],
  },
  {
    id: '01951000-0003-7000-8000-000000000001',
    slug: 'full-body-3-dias',
    name: 'Full Body (3 días)',
    description: 'Cuerpo completo 3 veces por semana basado en patrones compuestos fundamentales.',
    days: [
      {
        id: '01951000-0003-7000-8000-000000000301',
        name: 'Día 1: Full Body A',
        orderIndex: 0,
        exercises: [
          {
            id: '01951000-0003-7000-8000-000000030101',
            exerciseId: ex('sentadilla-trasera-barra'),
            orderIndex: 0,
            targetSets: 3,
            targetRepsMin: 6,
            targetRepsMax: 8,
            restSeconds: 150,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030102',
            exerciseId: ex('press-banca-plano-barra'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 6,
            targetRepsMax: 10,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030103',
            exerciseId: ex('remo-barra-inclinado'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030104',
            exerciseId: ex('plancha-abdominal'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 1,
            targetRepsMax: 1,
            restSeconds: 60,
            notes: 'Sostener 45–60 segundos por serie',
          },
        ],
      },
      {
        id: '01951000-0003-7000-8000-000000000302',
        name: 'Día 2: Full Body B',
        orderIndex: 1,
        exercises: [
          {
            id: '01951000-0003-7000-8000-000000030201',
            exerciseId: ex('peso-muerto-rumano-barra'),
            orderIndex: 0,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 10,
            restSeconds: 120,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030202',
            exerciseId: ex('press-militar-barra-pie'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 6,
            targetRepsMax: 10,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030203',
            exerciseId: ex('jalon-pecho-polea-alta'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030204',
            exerciseId: ex('curl-biceps-barra'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
      {
        id: '01951000-0003-7000-8000-000000000303',
        name: 'Día 3: Full Body C',
        orderIndex: 2,
        exercises: [
          {
            id: '01951000-0003-7000-8000-000000030301',
            exerciseId: ex('prensa-piernas-45'),
            orderIndex: 0,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030302',
            exerciseId: ex('press-banca-inclinado-mancuernas'),
            orderIndex: 1,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 90,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030303',
            exerciseId: ex('remo-mancuerna-unilateral'),
            orderIndex: 2,
            targetSets: 3,
            targetRepsMin: 8,
            targetRepsMax: 12,
            restSeconds: 75,
            notes: null,
          },
          {
            id: '01951000-0003-7000-8000-000000030304',
            exerciseId: ex('extension-triceps-polea-cuerda'),
            orderIndex: 3,
            targetSets: 3,
            targetRepsMin: 10,
            targetRepsMax: 15,
            restSeconds: 60,
            notes: null,
          },
        ],
      },
    ],
  },
];
