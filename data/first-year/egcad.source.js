'use strict';

/*
 * Engineering Graphics and Computer Aided Drafting (ME201ES) - Semester II.
 *
 * Public folder files used:
 *   - Mid-II 2025 ECE paper (two PDFs: questions 1-6 + figures for 7-8)
 *   - Jan/Feb 2024 supplementary paper, split across two PDF files (grouped into
 *     one exam sitting while preserving each question's own PDF file and page)
 *   - Aug/Sep 2023 regular paper (single-section paper with no Part A/B split)
 *   - Undated end-examination model paper (single-section paper with Unit headings)
 *
 * Duplicate copy evidence:
 *   "aug 23 supple.pdf" (Drive id 1XRLisA6es...) shows the identical Aug/Sep
 *   2023 Regular paper on page 1 and a blank second page; only the regular file
 *   (1mrAFLiQ9WLm2mEB-NZXGprtL_dxdsR00) is indexed here.
 *
 * None of the four EG-CAD papers print a Part A / Part B division or OR pairs;
 * all four carry `part: 'ALL'` and retain their printed choice instructions.
 */

module.exports = [
  {
    id: 'EGCAD-2025-MID2-ECE',
    paperName: 'B.Tech. II Semester Mid-Term Examination II, 25/06/2025',
    label: 'Mid-II 2025 (ECE-1)',
    session: 'Mid-Term II 2025',
    year: 2025,
    month: 6,
    examType: 'Mid-Term II',
    semester: 'II',
    regulation: 'MR-22',
    branch: 'ECE-1',
    choiceInstruction: 'Answer any FIVE full questions (5 × 6M = 30 Marks)',
    driveFileId: '1AGMX4FyDfpCKCR7nyeF52ZkvZ7sI7Csn',
    questions: [
      {
        qno: '1',
        part: 'ALL',
        marks: 6,
        chapter: 3,
        page: 1,
        question: 'A cone, diameter of base 50 mm and axis 50 mm is resting on its base on the H.P. It is cut by a section plane perpendicular to the V.P. inclined at 75° to the H.P and passing through the apex. Draw its front view, sectional top view and true shape of the section.'
      },
      {
        qno: '2',
        part: 'ALL',
        marks: 6,
        chapter: 3,
        page: 1,
        question: 'A cylinder of 40 mm diameter, 60 mm height and having its axis vertical, is cut by a section plane, perpendicular to the V.P., inclined at 45° to the H.P. and intersecting the axis 32 mm above the base. Draw its front view, sectional top view, sectional side view and true shape of the section.'
      },
      {
        qno: '3',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        question: 'Draw the development of the lateral surface of the part P of the pentagonal prism shown in fig.1. All dimensions are in mm.',
        figure: 'fig.1',
        figureNote: 'Pentagonal-prism development figure printed with Q3.'
      },
      {
        qno: '4',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        question: 'A square pyramid with side of base 30 mm and axis 50 mm long, is resting on its base on H.P with an edge of base parallel to V.P. It is cut by a section plane, perpendicular to V.P and inclined at 45° to H.P. and passing through the mid-point of the axis. Draw the development of the surface of the cut pyramid.'
      },
      {
        qno: '5',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        question: 'A vertical cylinder of 80 mm diameter and axis length 120 mm is completely penetrated by another cylinder of 60 mm diameter and axis length 110 mm, their axes bisecting each other at right angles. Draw their projections showing curves of penetration, assuming the axis of the penetrating cylinder to be parallel to the vertical plane.'
      },
      {
        qno: '6',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        question: 'A square prism, side of the base 30 mm long and the axis 50 mm long, has its base horizontal and an edge of the base parallel to the V.P. Draw the isometric view, when its axis is (i) vertical and (ii) horizontal.'
      },
      {
        id: 'EGCAD-2025-MID2-ECE-7',
        qno: '7',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        file: '1FGKxXEs34wOebh9TXKjy4UtGKmQTpHj8',
        question: 'Draw the isometric view of the model of steps, two views of which are shown in figure 2. All dimensions are in mm.',
        figure: 'fig.2',
        figureNote: 'Two-view step model printed with Q7 on page 2 PDF.'
      },
      {
        id: 'EGCAD-2025-MID2-ECE-8',
        qno: '8',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        file: '1FGKxXEs34wOebh9TXKjy4UtGKmQTpHj8',
        question: 'Draw the front view, top view and side view for the part shown in figure 3. All dimensions are in mm.',
        figure: 'fig.3',
        figureNote: 'Dimensioned part drawing printed with Q8 on page 2 PDF.'
      }
    ]
  },
  {
    id: 'EGCAD-2024-JF-SUP',
    paperName: 'B.Tech. II Semester Supplementary Examinations, Jan/Feb-2024',
    label: 'Supplementary Jan/Feb 2024 (CE, EEE, ME, ECE, MCT & MME)',
    session: 'Jan/Feb 2024 Supplementary',
    year: 2024,
    month: 1,
    examType: 'Supplementary',
    semester: 'II',
    regulation: 'MR-22',
    branch: 'Common to CE, EEE, ME, ECE, MCT & MME',
    choiceInstruction: 'Answer any FIVE Questions (Each question carries 12 marks)',
    driveFileId: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
    questions: [
      {
        id: 'EGCAD-2024-JF-SUP-1-1-a',
        qno: '1.a',
        part: 'ALL',
        marks: 6,
        chapter: 1,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Construct a scale of 1:40 to read metres, decimetres and centimetres and long enough to measure up to 6 m. Mark a distance of 4.76 m on it.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-1-b',
        qno: '1.b',
        part: 'ALL',
        marks: 6,
        chapter: 1,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Construct an ellipse when the distance of the focus from the directrix is equal to 50 mm and eccentricity is 2/3.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-2-a',
        qno: '2.a',
        part: 'ALL',
        marks: 6,
        chapter: 2,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Draw the projections of the following points on a common reference line keeping the distance between their projectors 30 mm apart. (i) Point E is 20 mm below the H.P. and 50 mm behind the V.P. (ii) Point F is in the V.P. and 50 mm below the H.P.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-2-b',
        qno: '2.b',
        part: 'ALL',
        marks: 6,
        chapter: 2,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A 80 mm long line PQ has end P 20 mm above H.P. and 40 mm in front of the V.P. The line is inclined at 30° to the H.P. and is parallel to the V.P. Draw the projections of the line.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-3-a',
        qno: '3.a',
        part: 'ALL',
        marks: 6,
        chapter: 2,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A hexagonal plane of side 30 mm and the plane is in the H.P. one edge of the plane is inclined at 45° to the V.P. Draw its projections.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-3-b',
        qno: '3.b',
        part: 'ALL',
        marks: 6,
        chapter: 3,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A pentagonal prism of base side 30 mm and axis 60 mm has one of its bases in the V.P. Draw its front view and top view when the base edge is inclined 30° to H.P.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-4-a',
        qno: '4.a',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Draw the development of the lateral surface of a square pyramid of base side 40 mm and axis 60 mm, resting on its base on the H.P. such that all the sides of the base are equally inclined to the V.P.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-4-b',
        qno: '4.b',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Cylinder of base diameter 50 mm and axis 70 mm is resting on ground with its axis vertical. It is cut by a section plane perpendicular to the V.P., inclined at 45° to the H.P., passing through mid point of the axis. Draw the development of its lateral surface of the bottom part of the cylinder.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-1-5-a',
        qno: '5.a',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        file: '1W01mSOUuBjZYbvG1vcRLq2D3LTI0MnXS',
        locationHint: 'Page 1 PDF of Jan/Feb 2024 Supplementary.',
        figure: 'fig.a',
        figureNote: 'Front and top views of the casting printed as Figure (a) on page 1 PDF.',
        question: 'Front and top views of a casting are shown in Figure (a). Draw its isometric view.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-5-b',
        qno: '5.b',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        figure: 'fig.b',
        figureNote: 'Isometric view of the object printed as Figure (b) on page 2 PDF.',
        question: 'The isometric view of an object is shown in Figure (b). Draw front and top views of an object.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-6-a',
        qno: '6.a',
        part: 'ALL',
        marks: 6,
        chapter: 1,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Draw an involute of a hexagon of side 25 mm.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-6-b',
        qno: '6.b',
        part: 'ALL',
        marks: 6,
        chapter: 2,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'Draw the projections of a 70 mm long line PQ, situated in the V.P. and inclined at 30° to the H.P. The end P of the line is 25 mm above the H.P.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-7-a',
        qno: '7.a',
        part: 'ALL',
        marks: 6,
        chapter: 3,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A pentagonal pyramid of base side 30 mm and axis 60 mm is resting on its base in the H.P. with an edge of the base parallel to the V.P. A horizontal section plane cuts the pyramid bisecting the axis. Draw its front view and sectional top view.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-7-b',
        qno: '7.b',
        part: 'ALL',
        marks: 6,
        chapter: 4,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A vertical cylinder of base diameter 70 mm is resting on its base on the H.P. It is penetrated by another cylinder of base diameter 50 mm, the axis of which is parallel to both the principal planes. The two axes are 8 mm apart. Draw the projections and show the curves of intersection.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-8-a',
        qno: '8.a',
        part: 'ALL',
        marks: 6,
        chapter: 5,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'A sphere of diameter 50 mm is surmounted centrally on the top of a square block of side 60 mm and thickness 20 mm. Draw the isometric view of the arrangement.'
      },
      {
        id: 'EGCAD-2024-JF-SUP-2-8-b',
        qno: '8.b',
        part: 'ALL',
        marks: 6,
        chapter: 2,
        page: 1,
        file: '1DL0uup06MBlmkEKWm8dJuVeQpy_hyrMv',
        locationHint: 'Page 2 PDF of Jan/Feb 2024 Supplementary.',
        question: 'List the arc tools used in auto CAD.'
      }
    ]
  },
  {
    id: 'EGCAD-2023-AUGSEP-REG',
    paperName: 'B.Tech. II Semester Regular Examinations, Aug/Sep-2023',
    label: 'Regular Aug/Sep 2023 (CE, EEE, ME, MCT & MME)',
    session: 'Aug/Sep 2023',
    year: 2023,
    month: 8,
    examType: 'Semester End',
    semester: 'II',
    regulation: 'MR-22',
    courseCode: 'B223CP8B',
    branch: 'Common to CE, EEE, ME, MCT & MME',
    choiceInstruction: 'Answer any FIVE Questions (Each question carries 12 marks)',
    driveFileId: '1mrAFLiQ9WLm2mEB-NZXGprtL_dxdsR00',
    questions: [
      '1.a|ALL|12|1|1|To construct a parabola, when the distance of the focus from the directrix is 50 mm. Draw a normal and tangent to the curve at any point on it.',
      '2.a|ALL|12|2|1|A thin circular plate of 70 mm diameter is resting on its circumference such that its plane is inclined 60° to the HP and 30° to the VP. Draw the projections of the plate.',
      '3.a|ALL|12|3|1|Draw the projection of a cylinder 75 mm diameter and 100 mm long lying on the ground with its axis inclined at 30° to the VP and parallel to the ground.',
      '4.a|ALL|12|4|1|Draw the development of the pentagonal prism having side of base 35 mm one of its side is perpendicular to the VP and its axis is 70 mm long.',
      '5.a|ALL|12|5|1|Draw the isometric projection of a pentagonal pyramid of base 40 mm side and axis 80 mm long one of the base side is parallel to VP.',
      '6.a|ALL|6|1|1|To draw rectangular hyperbola given the position of point P on it, 40 mm and 20 mm from the asymptotes.',
      '6.b|ALL|6|2|1|Two points A and B are in the HP. The point A is 30 mm in front of the VP, while B is behind the VP. The distance between their projectors is 75 mm and the line joining their top views makes an angle of 45° with XY. Find the distance of the point B from the VP.',
      '7.a|ALL|6|3|1|A cube of 50 mm long edges is resting on the HP, with its vertical faces equally inclined to the VP. Draw its projections.',
      '7.b|ALL|6|4|1|Draw the development of the square pyramid of base 40 mm side and axis is 75 mm long, one of its base side is parallel to VP.',
      '8.a|ALL|6|5|1|Draw the isometric projection of a square prism of 40 mm side of base and 60 mm altitude when its axis is perpendicular to HP.',
      '8.b|ALL|6|3|1|Draw the projections of a cylinder of base 30 mm diameter and axis 50 mm long resting with its base on HP and axis 25 mm in front of VP.'
    ]
  },
  {
    id: 'EGCAD-MODEL-UNDATED',
    paperName: 'B.Tech. II Semester End Examinations (Model Question Paper)',
    label: 'End Examination Model Paper (ME201ES)',
    session: 'Undated model paper',
    year: null,
    month: null,
    examType: 'Model Paper',
    semester: 'II',
    regulation: 'MR-22',
    courseCode: 'ME201ES',
    branch: 'Common to CE, EEE, ME, ECE, MCT & MME',
    choiceInstruction: 'Answer any FIVE Questions (Each question carries 12 marks)',
    driveFileId: '1nXeiDa6HsLtaozRG6tYczUX-Vo6FfTuv',
    questions: [
      '1|ALL|12|1|1|A circle of 50 mm diameter rolls along a line for one revolution clock wise. Draw the locus of a point on the curve which is in contact with the line. Also, draw a tangent and normal to the curve, at a point 40 mm from the directing line.',
      '2|ALL|12|2|1|A regular pentagonal lamina of 30 mm side has one side on the ground. Its plane is inclined at 60° to the horizontal plane (H.P) and perpendicular to the vertical plane (V.P). Draw its front view, top view and side view projections.',
      '3|ALL|12|3|1|A hexagonal prism has one of its rectangular faces parallel to the ground. Its axis is perpendicular to the vertical plane (V.P) and 40 mm above the ground. Draw its front view and top view projections when the nearer end is 15 mm in front of V.P. The hexagonal prism side of base 30 mm and axis 65 mm long.',
      '4|ALL|12|4|1|A vertical cylinder of 60 mm diameter is completely penetrated by another cylinder of 50 mm diameter, their axes bisecting each other at right angles. Draw their projections showing curves of penetration, assuming the axis of the penetrating cylinder parallel to the V.P.',
      {
        qno: '5',
        part: 'ALL',
        marks: 12,
        chapter: 5,
        page: 1,
        question: 'Draw the front view, top view and right side view for the part shown in fig.1. All dimensions are in mm.',
        figure: 'fig.1',
        figureNote: 'Dimensioned part drawing printed as Fig. 1.'
      },
      '6.a|ALL|6|1|2|Construct a hyperbola when the distance of the focus from the directrix is equal to 60 mm and eccentricity is 3/2',
      '6.b|ALL|6|2|2|The top view of a 80 mm long line measures 65 mm, while its front view is 56 mm. Its one end A is 12 mm above horizontal plane (H.P) and 18 mm in front of vertical plane (V.P). Draw the front view & top view projections of the line.',
      '7.a|ALL|6|3|2|A pentagonal pyramid, side of base 30 mm and axis 60 mm long, with its base on H.P. and one of the edge of the base is perpendicular to V.P. It is cut by a section plane perpendicular to V.P. and passing through the axis at a point 35 mm above the base. Draw the sectional front view and the sectional top view.',
      '7.b|ALL|6|4|2|Draw the development of the lateral surface of Hexagonal pyramid, side 30 mm and its axis 65 mm.',
      '8.a|ALL|8|5|2|Draw the isometric view of hexagonal plane, side 30 mm.',
      '8.b|ALL|4|2|2|State editing commands used in AUTOCAD.'
    ]
  }
];
