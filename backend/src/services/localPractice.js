// Small, deterministic C tracing exercises for broad introductory topics.
export function localPractice({ topic, difficulty, numberOfQuestions, content }) {
  if (content || !/^(?:complete )?c (?:programming|language)(?: course)?(?:: beginner to advanced)?$/i.test(topic)) return null;

  return Array.from({ length: numberOfQuestions }, (_, index) => {
    const a = index + 4;
    const b = 2 + Math.floor(index / 3) % 3;
    const quotient = Math.floor(a / b);
    const exercises = {
      easy: [
        [`int x = ${a}; x += ${b};`, a + b, "The += operator adds the right operand to x."],
        [`int x = ${a} * ${b} + 1;`, a * b + 1, "Multiplication happens before addition."],
        [`int x = ${a}; --x;`, a - 1, "The decrement operator subtracts one."],
      ],
      medium: [
        [`int x = ${a} / ${b};`, quotient, "Integer division truncates toward zero."],
        [`int v[] = {0, ${a}, ${b}}; int x = v[1] - v[2];`, a - b, "Array indices start at zero, so subtract the third element from the second."],
        [`int x = ${a}; int *p = &x; *p *= ${b};`, a * b, "Writing through p multiplies x because p points to x."],
      ],
      hard: [
        [`int x = 0; for (int i = 0; i < ${a}; i += ${b}) x += i;`,
          b * Math.ceil(a / b) * (Math.ceil(a / b) - 1) / 2, "Sum the multiples of the step starting at zero and stopping before the upper bound."],
        [`int v[] = {${a}, ${b}, 1}; int *p = v; int x = *p++; x += *p;`, a + b, "The postfix increment advances p after using its old value. Add the first two elements."],
        [`int x = (${a} << 1) | 1;`, 2 * a + 1, "The shift doubles this small positive value. Bitwise OR then sets the low bit."],
      ],
    };
    const [code, value, reason] = exercises[difficulty][index % 3];
    const correctOptionIndex = (index * 3 + b) % 4;
    return {
      topic, order: index + 1, questionType: "mcq", marks: 1,
      questionText: `In C, what is the final value of x? ${code}`,
      options: Array.from({ length: 4 }, (_, i) => ({ text: String(value + i - correctOptionIndex) })),
      correctOptionIndex,
      explanation: `${reason} The final value is ${value}.`,
    };
  });
}
