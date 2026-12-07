'use strict';

/*
 * Electronic Devices and Circuits (EC101ES) - Semester I.
 *
 * The public EDC PYQ folder contains one scan: EDC mr25 jan 2026 regular
 * (Drive id 1VD6CwPJmoY87P451coK0vg5qiVRxANQt). It is a single JPEG holding
 * both printed sides of the paper, so every record cites page 1 of that file.
 *
 * Unit placement follows the MR-25 EDC unit titles in SUBJECTS_DATA:
 *   1 Diode Characteristics and Applications
 *   2 Bipolar Junction Transistor (BJT)
 *   3 BJT Biasing
 *   4 Transistor Amplifiers
 *   5 Field Effect Transistors and Advanced Devices
 *
 * Part A = 5 x 2 marks, Part B = 5 x 10 marks with printed OR pairs 2-6.
 */

module.exports = [
  {
    id: 'EDC-2026-JAN-REG',
    paperName: 'B.Tech. I Semester Regular Examinations, January 2026',
    label: 'Regular January 2026 (MR-25)',
    session: 'January 2026',
    year: 2026,
    month: 1,
    examType: 'Semester End',
    semester: 'I',
    regulation: 'MR-25',
    courseCode: 'B156CS5',
    branch: 'Computer Science and Engineering',
    driveFileId: '1VD6CwPJmoY87P451coK0vg5qiVRxANQt',
    questions: [
      '1.a|A|2|1|1|Draw the output signal of full wave rectifier with and without filters. Consider the input sinusoidal signal with 3mV peak signal for 1KHz frequency.',
      '1.b|A|2|2|1|What is Early effect?',
      '1.c|A|2|3|1|List the different biasing techniques.',
      '1.d|A|2|4|1|What is the condition to consider the approximate model analysis of CE amplifier?',
      '1.e|A|2|5|1|What is voltage-controlled device?',
      '2.a|B|5|1|1|Explain the operation of positive clipper with relevant circuit diagram and waveforms.|2|A',
      '2.b|B|5|1|1|Explain the operation of Zener Diode as Voltage Regulator.|2|A',
      '2.c|B|5|1|1|Distinguish between transition and diffusion capacitance of the p-n junction diode.|2|B',
      '2.d|B|5|1|1|Determine VL, IL, IZ, and IR (current through resistor Rs) for the network given below: Consider Vs = 20V, VZ = 10V, Rs = 220Ω, RL = 470 Ω and PZmax = 400mW.|2|B|2.d|Regulator circuit printed below Q2(d).',
      '3.a|B|5|2|1|Explain the input and output characteristic of the BJT in Common Emitter Configuration.|3|A',
      '3.b|B|5|2|1|Deduce the relation between α, β and γ.|3|A',
      '3.c|B|5|2|1|Explain the different regions of operation of transistor and its applications.|3|B',
      '3.d|B|5|4|1|Draw the h-parameters equivalent circuit for a common base configuration. Define the h-parameters of the transistor in CB configuration.|3|B',
      '4.a|B|5|3|1|Explain the need for biasing the transistor. Define the stability factors.|4|A',
      '4.b|B|5|3|1|Determine the operating point of the transistor in CE Configuration using Fixed Bias technique with β = 150, VBE = 0.3V, VCC = 12V, RC = 3.3 KΩ and RB = 470 KΩ.|4|A',
      {
        qno: '4.c',
        part: 'B',
        marks: 5,
        chapter: 3,
        page: 1,
        question: "Draw the voltage divider bias circuit and deduce the expression for its stability factor (S').",
        orGroup: '4',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q4(c)).'
      },
      {
        qno: '4.d',
        part: 'B',
        marks: 5,
        chapter: 3,
        page: 1,
        question: 'Mention the advantages and disadvantages of the fixed bias and collector to base bias circuits.',
        orGroup: '4',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q4(d)).'
      },
      {
        qno: '5.a',
        part: 'B',
        marks: 5,
        chapter: 4,
        page: 1,
        question: 'Using h-parameter model of CB amplifier, define and deduce the expressions for current gain, voltage gain, input resistance.',
        orGroup: '5',
        orRole: 'A',
        locationHint: 'Lower printed page inside the two-page scan (Q5(a)).'
      },
      {
        qno: '5.b',
        part: 'B',
        marks: 5,
        chapter: 4,
        page: 1,
        question: 'A CB amplifier has Rs = 1KΩ and RL = 12 KΩ, consider h- parameters as hib = 22Ω, hfb = -0.98, hob = 0.49μA/V, hrb = 2.9 x10^-4. Calculate the values of input resistance, output resistance, current gain and voltage gain.',
        orGroup: '5',
        orRole: 'A',
        locationHint: 'Lower printed page inside the two-page scan (Q5(b)).'
      },
      {
        qno: '5.c',
        part: 'B',
        marks: 5,
        chapter: 4,
        page: 1,
        question: 'What is the purpose of emitter bypass capacitor in the CE amplifier? Explain impact of it on voltage gain, input resistance and stability of the CE amplifier.',
        orGroup: '5',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q5(c)).'
      },
      {
        qno: '5.d',
        part: 'B',
        marks: 5,
        chapter: 4,
        page: 1,
        question: 'A CE amplifier with RC = 3.3KΩ, RE = 1KΩ, hfe =100 and hie=1 KΩ, determine the voltage gain of the amplifier with and without emitter bypass capacitor using approximate model.',
        orGroup: '5',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q5(d)).'
      },
      {
        qno: '6.a',
        part: 'B',
        marks: 5,
        chapter: 5,
        page: 1,
        question: 'Compare BJT, JFET and MOSFET transistors.',
        orGroup: '6',
        orRole: 'A',
        locationHint: 'Lower printed page inside the two-page scan (Q6(a)).'
      },
      {
        qno: '6.b',
        part: 'B',
        marks: 5,
        chapter: 5,
        page: 1,
        question: 'Explain the operation and characteristics of the MOSFET in enhancement mode.',
        orGroup: '6',
        orRole: 'A',
        locationHint: 'Lower printed page inside the two-page scan (Q6(b)).'
      },
      {
        qno: '6.c',
        part: 'B',
        marks: 5,
        chapter: 5,
        page: 1,
        question: 'Explain the operation of Photo Diode and LED.',
        orGroup: '6',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q6(c)).'
      },
      {
        qno: '6.d',
        part: 'B',
        marks: 5,
        chapter: 5,
        page: 1,
        question: 'Explain the characteristics of the UJT.',
        orGroup: '6',
        orRole: 'B',
        locationHint: 'Lower printed page inside the two-page scan (Q6(d)).'
      }
    ]
  }
];
