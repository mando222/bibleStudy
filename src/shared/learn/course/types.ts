export interface CourseNote {
  text: string
  /** Greek and what it means. */
  examples?: [greek: string, english: string][]
  /** A small chart. The first row holds the headings. */
  table?: string[][]
}

/**
 * One day of the Greek course. The lessons are written for this project. The Greek passage itself is
 * never stored here: it is read from the bundled New Testament when the lesson opens.
 */
export interface CourseDay {
  day: number
  title: string
  /** Letters to introduce, in alphabet order. */
  letters?: string
  notes: CourseNote[]
  /** Words to learn: "Strong's number|dictionary form|meaning". */
  words: string[]
  /** Names and rare words explained during the reading but not taught. Same form as `words`. */
  met?: string[]
  /** For each verse, its lines: how many Greek words the line covers, then what they say. */
  lines: Record<string, string[]>
  /** How to say each line aloud, while the letters are still new. */
  say?: Record<string, string[]>
  compare?: { ref: string; ask: string }
  /** Questions. The first answer is the right one; the screen shuffles them. */
  check: string[][]
}
