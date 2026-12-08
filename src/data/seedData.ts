import type { Patient, User, Visit } from '../types/clinic';

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getOffsetDateStr(dayOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPastDateStr(daysAgo: number): string {
  return getOffsetDateStr(-daysAgo);
}

export const SEED_USERS: User[] = [
  {
    id: 'usr-akka',
    username: 'akka',
    password: '123',
    displayName: 'Dr. Akka',
    role: 'doctor',
    specialization: 'General Medicine',
  },
  {
    id: 'usr-anna',
    username: 'anna',
    password: '123',
    displayName: 'Dr. Anna',
    role: 'doctor',
    specialization: 'General Physician',
  },
  {
    id: 'usr-annaka',
    username: 'annaka',
    password: '123',
    displayName: 'Dr. Annaka',
    role: 'doctor',
    specialization: 'Family Medicine',
  },
  {
    id: 'usr-frontdesk',
    username: 'frontdesk',
    password: '123',
    displayName: 'Front Desk',
    role: 'frontdesk',
  },
];

export const SEED_DIAGNOSES: string[] = [
  'Upper Respiratory Tract Infection (URTI)',
  'Viral Fever',
  'Essential Hypertension',
  'Type 2 Diabetes Mellitus',
  'Acute Gastroenteritis',
  'Acid Peptic Disease (APD)',
  'Allergic Rhinitis',
  'Bronchial Asthma',
  'Urinary Tract Infection (UTI)',
  'Migraine',
  'Iron Deficiency Anemia',
  'Hypothyroidism',
  'Osteoarthritis',
  'Lower Back Pain',
];

export const SEED_DRUGS: string[] = [
  'Tab. Paracetamol 650mg',
  'Tab. Dolo 650',
  'Tab. Amoxicillin 500mg',
  'Tab. Augmentin 625mg',
  'Tab. Azithromycin 500mg',
  'Tab. Cetirizine 10mg',
  'Tab. Montair LC',
  'Tab. Pantoprazole 40mg',
  'Cap. Pan-D',
  'Tab. Metformin 500mg',
  'Tab. Amlodipine 5mg',
  'Tab. Telmisartan 40mg',
  'Tab. Atorvastatin 10mg',
  'Tab. Ibuprofen 400mg',
  'Tab. Aceclofenac + Paracetamol',
  'Tab. Ondansetron 4mg',
  'Tab. Ciprofloxacin 500mg',
  'Tab. Cefixime 200mg',
  'Tab. Multivitamin (Becosules)',
  'Tab. Vitamin D3 60000 IU',
  'Tab. Calcium + Vitamin D3',
  'Tab. Iron + Folic Acid',
  'Syp. Ambroxol + Guaifenesin',
  'Syp. Dextromethorphan',
  'ORS Powder',
  'Inhaler Salbutamol',
];

export const SEED_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    opNumber: 'OP-1001',
    name: 'Meenakshi Sundaram',
    age: 54,
    sex: 'Female',
    address: '14 Gandhi Nagar, Anna Salai',
    phone: '9840123456',
    createdAt: getPastDateStr(45),
  },
  {
    id: 'pat-2',
    opNumber: 'OP-1002',
    name: 'Arjun Karthik',
    age: 32,
    sex: 'Male',
    address: '22 Lake View Road, Adyar',
    phone: '9840654321',
    createdAt: getPastDateStr(38),
  },
  {
    id: 'pat-3',
    opNumber: 'OP-1003',
    name: 'Fathima Begum',
    age: 41,
    sex: 'Female',
    address: '8 Mosque Street, Triplicane',
    phone: '9840987654',
    createdAt: getPastDateStr(32),
  },
  {
    id: 'pat-4',
    opNumber: 'OP-1004',
    name: 'Suresh Babu',
    age: 61,
    sex: 'Male',
    address: '45 Bharathi Street, Velachery',
    phone: '9841223344',
    createdAt: getPastDateStr(29),
  },
  {
    id: 'pat-5',
    opNumber: 'OP-1005',
    name: 'Priya Dharshini',
    age: 27,
    sex: 'Female',
    address: '12 Temple Avenue, Mylapore',
    phone: '9841556677',
    createdAt: getPastDateStr(24),
  },
  {
    id: 'pat-6',
    opNumber: 'OP-1006',
    name: 'Mohammed Ismail',
    age: 49,
    sex: 'Male',
    address: '19 Peters Road, Royapettah',
    phone: '9841778899',
    createdAt: getPastDateStr(19),
  },
  {
    id: 'pat-7',
    opNumber: 'OP-1007',
    name: 'Lakshmi Narayanan',
    age: 68,
    sex: 'Female',
    address: '7 West Masi Street, T. Nagar',
    phone: '9841990011',
    createdAt: getPastDateStr(15),
  },
  {
    id: 'pat-8',
    opNumber: 'OP-1008',
    name: 'Vigneshwaran K',
    age: 23,
    sex: 'Male',
    address: '31 Anna Main Road, KK Nagar',
    phone: '9842112233',
    createdAt: getPastDateStr(12),
  },
  {
    id: 'pat-9',
    opNumber: 'OP-1009',
    name: 'Aisha Siddiqui',
    age: 36,
    sex: 'Female',
    address: '5 Greams Lane, Thousand Lights',
    phone: '9842334455',
    createdAt: getPastDateStr(8),
  },
  {
    id: 'pat-10',
    opNumber: 'OP-1010',
    name: 'Rajeshwari Mohan',
    age: 58,
    sex: 'Female',
    address: '104 2nd Avenue, Anna Nagar',
    phone: '9842556677',
    createdAt: getPastDateStr(4),
  },
];

export function createSeedVisits(): Visit[] {
  const today = getTodayDateStr();
  const prev1 = getPastDateStr(30);
  const prev2 = getPastDateStr(14);
  const prev3 = getPastDateStr(21);
  const tomorrow = getOffsetDateStr(1);
  const inThreeDays = getOffsetDateStr(3);

  return [
    // Previous visit for Meenakshi (so Previous Visits + Repeat Prescription work out of the box)
    {
      id: 'vis-prev-1',
      patientId: 'pat-1',
      visitDate: prev1,
      createdAt: `${prev1}T10:15:00`,
      doctorName: 'Dr. Akka',
      status: 'completed',
      vitals: {
        bp: '142/88',
        pulse: '78',
        temperature: '98.4',
        spo2: '98',
        allergies: 'Sulfa drugs',
      },
      clinicalNotes: {
        complaints: 'Mild headache in the morning, occasional giddiness for 4 days.',
        diagnoses: ['Essential Hypertension', 'Type 2 Diabetes Mellitus'],
        plan: 'Continue regular antihypertensive & diabetic medications. Low-salt diet, 30 min daily walk. Review after 1 month with FBS/PPBS.',
      },
      prescription: {
        items: [
          {
            id: 'rx-1',
            drugName: 'Tab. Amlodipine 5mg',
            dosage: '1-0-0',
            days: '30',
            quantity: '30',
            remarks: 'After breakfast',
          },
          {
            id: 'rx-2',
            drugName: 'Tab. Metformin 500mg',
            dosage: '1-0-1',
            days: '30',
            quantity: '60',
            remarks: 'After food',
          },
          {
            id: 'rx-3',
            drugName: 'Tab. Atorvastatin 10mg',
            dosage: '0-0-1',
            days: '30',
            quantity: '30',
            remarks: 'At bedtime',
          },
        ],
        reviewDate: today,
        reviewInvestigations: 'FBS, PPBS, HbA1c, Lipid Profile',
      },
    },
    // Previous visit for Arjun
    {
      id: 'vis-prev-2',
      patientId: 'pat-2',
      visitDate: prev2,
      createdAt: `${prev2}T11:30:00`,
      doctorName: 'Dr. Anna',
      status: 'completed',
      vitals: {
        bp: '118/76',
        pulse: '84',
        temperature: '100.8',
        spo2: '99',
        allergies: 'None known',
      },
      clinicalNotes: {
        complaints: 'Fever with throat pain and mild dry cough for 2 days.',
        diagnoses: ['Upper Respiratory Tract Infection (URTI)'],
        plan: 'Warm saline gargles, adequate hydration, rest for 3 days.',
      },
      prescription: {
        items: [
          {
            id: 'rx-4',
            drugName: 'Tab. Dolo 650',
            dosage: '1-1-1',
            days: '3',
            quantity: '9',
            remarks: 'After food (SOS for fever)',
          },
          {
            id: 'rx-5',
            drugName: 'Tab. Cetirizine 10mg',
            dosage: '0-0-1',
            days: '5',
            quantity: '5',
            remarks: 'At bedtime',
          },
        ],
        reviewDate: '',
        reviewInvestigations: 'CBC if fever persists > 3 days',
      },
    },
    // Previous visit for Suresh Babu
    {
      id: 'vis-prev-3',
      patientId: 'pat-4',
      visitDate: prev3,
      createdAt: `${prev3}T09:45:00`,
      doctorName: 'Dr. Akka',
      status: 'completed',
      vitals: {
        bp: '138/84',
        pulse: '72',
        temperature: '98.5',
        spo2: '98',
        allergies: 'Penicillin',
      },
      clinicalNotes: {
        complaints: 'Bilateral knee stiffness in the morning for 2 weeks.',
        diagnoses: ['Osteoarthritis'],
        plan: 'Warm compress, quadriceps strengthening exercises, avoid squatting.',
      },
      prescription: {
        items: [
          {
            id: 'rx-6',
            drugName: 'Tab. Calcium + Vitamin D3',
            dosage: '0-1-0',
            days: '30',
            quantity: '30',
            remarks: 'After lunch',
          },
          {
            id: 'rx-7',
            drugName: 'Tab. Aceclofenac + Paracetamol',
            dosage: '1-0-1',
            days: '5',
            quantity: '10',
            remarks: 'After food (SOS for pain)',
          },
        ],
        reviewDate: today,
        reviewInvestigations: 'Serum Calcium, Vitamin D',
      },
    },
    // Previous visit for Vigneshwaran with Review Date = TODAY (not yet checked in)
    {
      id: 'vis-prev-4',
      patientId: 'pat-8',
      visitDate: getPastDateStr(10),
      createdAt: `${getPastDateStr(10)}T11:00:00`,
      doctorName: 'Dr. Anna',
      status: 'completed',
      vitals: {
        bp: '116/74',
        pulse: '80',
        temperature: '99.6',
        spo2: '99',
        allergies: 'None known',
      },
      clinicalNotes: {
        complaints: 'Persistent fatigue and low-grade evening fever for 1 week.',
        diagnoses: ['Viral Fever'],
        plan: 'Adequate rest, fluids, review with CBC and ESR.',
      },
      prescription: {
        items: [
          {
            id: 'rx-8',
            drugName: 'Tab. Paracetamol 650mg',
            dosage: '1-0-1',
            days: '5',
            quantity: '10',
            remarks: 'After food',
          },
          {
            id: 'rx-9',
            drugName: 'Tab. Multivitamin (Becosules)',
            dosage: '0-1-0',
            days: '10',
            quantity: '10',
            remarks: 'After lunch',
          },
        ],
        reviewDate: today,
        reviewInvestigations: 'CBC, ESR',
      },
    },
    // Previous visit for Aisha with Review Date = TOMORROW (upcoming review)
    {
      id: 'vis-prev-5',
      patientId: 'pat-9',
      visitDate: getPastDateStr(15),
      createdAt: `${getPastDateStr(15)}T12:15:00`,
      doctorName: 'Dr. Akka',
      status: 'completed',
      vitals: {
        bp: '122/78',
        pulse: '76',
        temperature: '98.4',
        spo2: '99',
        allergies: 'None known',
      },
      clinicalNotes: {
        complaints: 'Weight gain, hair fall, and tiredness for 2 months.',
        diagnoses: ['Hypothyroidism'],
        plan: 'Repeat thyroid panel and review dosage.',
      },
      prescription: {
        items: [
          {
            id: 'rx-10',
            drugName: 'Tab. Iron + Folic Acid',
            dosage: '0-1-0',
            days: '15',
            quantity: '15',
            remarks: 'After lunch',
          },
        ],
        reviewDate: tomorrow,
        reviewInvestigations: 'TSH, Free T4',
      },
    },
    // Previous visit for Rajeshwari Mohan with Review Date = TODAY
    {
      id: 'vis-prev-6',
      patientId: 'pat-10',
      visitDate: getPastDateStr(25),
      createdAt: `${getPastDateStr(25)}T10:30:00`,
      doctorName: 'Dr. Akka',
      status: 'completed',
      vitals: {
        bp: '146/90',
        pulse: '78',
        temperature: '98.4',
        spo2: '98',
        allergies: 'None known',
      },
      clinicalNotes: {
        complaints: 'Occasional chest heaviness on exertion and elevated BP readings at home.',
        diagnoses: ['Essential Hypertension'],
        plan: 'Started Telmisartan 40mg OD. Low-salt diet. Review with ECG and Fasting Lipid Profile.',
      },
      prescription: {
        items: [
          {
            id: 'rx-11',
            drugName: 'Tab. Telmisartan 40mg',
            dosage: '1-0-0',
            days: '25',
            quantity: '25',
            remarks: 'After breakfast',
          },
          {
            id: 'rx-12',
            drugName: 'Tab. Atorvastatin 10mg',
            dosage: '0-0-1',
            days: '25',
            quantity: '25',
            remarks: 'At bedtime',
          },
        ],
        reviewDate: today,
        reviewInvestigations: 'Fasting Lipid Profile, ECG',
      },
    },
    // Today's Appointments (5 patients)
    {
      id: 'vis-today-1',
      patientId: 'pat-1',
      visitDate: today,
      appointmentTime: '09:30',
      createdAt: `${today}T09:10:00`,
      doctorName: 'Dr. Akka',
      status: 'vitals_done',
      vitals: {
        bp: '130/82',
        pulse: '74',
        temperature: '98.6',
        spo2: '99',
        allergies: 'Sulfa drugs',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    {
      id: 'vis-today-2',
      patientId: 'pat-2',
      visitDate: today,
      appointmentTime: '10:00',
      createdAt: `${today}T09:35:00`,
      doctorName: 'Dr. Anna',
      status: 'waiting',
      vitals: {
        bp: '',
        pulse: '',
        temperature: '',
        spo2: '',
        allergies: 'None known',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    {
      id: 'vis-today-3',
      patientId: 'pat-3',
      visitDate: today,
      appointmentTime: '10:15',
      createdAt: `${today}T10:00:00`,
      doctorName: 'Dr. Annaka',
      status: 'waiting',
      vitals: {
        bp: '',
        pulse: '',
        temperature: '',
        spo2: '',
        allergies: '',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    {
      id: 'vis-today-4',
      patientId: 'pat-4',
      visitDate: today,
      appointmentTime: '10:45',
      createdAt: `${today}T10:20:00`,
      doctorName: 'Dr. Akka',
      status: 'vitals_done',
      vitals: {
        bp: '134/80',
        pulse: '70',
        temperature: '98.4',
        spo2: '98',
        allergies: 'Penicillin',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    {
      id: 'vis-today-5',
      patientId: 'pat-5',
      visitDate: today,
      appointmentTime: '11:15',
      createdAt: `${today}T10:45:00`,
      doctorName: 'Dr. Anna',
      status: 'waiting',
      vitals: {
        bp: '',
        pulse: '',
        temperature: '',
        spo2: '',
        allergies: '',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    // Upcoming Appointments (2 patients)
    {
      id: 'vis-upcoming-1',
      patientId: 'pat-6',
      visitDate: tomorrow,
      appointmentTime: '10:00',
      createdAt: `${today}T08:30:00`,
      doctorName: 'Dr. Akka',
      status: 'waiting',
      vitals: {
        bp: '',
        pulse: '',
        temperature: '',
        spo2: '',
        allergies: '',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
    {
      id: 'vis-upcoming-2',
      patientId: 'pat-7',
      visitDate: inThreeDays,
      appointmentTime: '11:30',
      createdAt: `${today}T08:45:00`,
      doctorName: 'Dr. Anna',
      status: 'waiting',
      vitals: {
        bp: '',
        pulse: '',
        temperature: '',
        spo2: '',
        allergies: '',
      },
      clinicalNotes: {
        complaints: '',
        diagnoses: [],
        plan: '',
      },
      prescription: {
        items: [],
        reviewDate: '',
        reviewInvestigations: '',
      },
    },
  ];
}
