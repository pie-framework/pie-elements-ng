export default {
  mode: 'symbolic',
  tests: [
    // 2-way inequalities in one variable
    {
      target: '2x<4',
      eq: ['4>2x', 'x+x < 2*2', 'x<2'],
      ne: ['x*(-1)<2*(-1)'],
    },
    {
      target: '2x≤4',
      eq: ['4≥2x', 'x+x ≤ 2*2', 'x≤2'],
      ne: ['x<2', '3x≤4', 'x*(-1)≤2*(-1)', '2x≥4', '2x=4'],
    },
    {
      target: '2x>4',
      eq: ['4<2x', 'x+x > 2*2'],
      ne: ['x*(-1)>2*(-1)', '2x<4', '2x=4'],
    },
    {
      target: '2x≥4',
      eq: ['4≤2x', 'x+x ≥ 2*2'],
      ne: ['x*(-1)≥2*(-1)'],
    },
    {
      target: '2x+y≤4+y',
      eq: ['4≥2x', 'x+x ≤ 2*2', '4x≤8', '2x+y-y-4≤0'],
      ne: ['x<2', '3x≤4', 'x<3', '-2x-y≤-4-y'],
    },
    {
      target: '\\frac{2x+4}{10}>4',
      eq: ['\\frac{x+2}{5}>4', '\\frac{x}{5}+\\frac{2}{5}>4'],
      ne: ['\\frac{x+3}{5}>4', '\\frac{2x}{5}+\\frac{2}{5}>4'],
    },
    {
      target: '\\frac{(2x-3)+9(4)}{4}≥\\frac{9+4x}{3}',
      eq: ['\\frac{2x-3+36}{4}≥\\frac{9+4x}{3}', '\\frac{2x+33}{4}≥\\frac{9+4x}{3}'],
      ne: ['\\frac{2x+3+36}{4}≥\\frac{9+4x}{3}', '\\frac{2x-33}{4}≥\\frac{9+4x}{3}'],
    },
    {
      target: '\\frac{5x-2}{3}-\\frac{7x-3}{5}>\\frac{x}{4}',
      eq: ['\\frac{5(5x-2)-3(7x-3)}{15}>\\frac{x}{4}'],
      ne: ['\\frac{5.1(5x-2)-3(7x-3)}{15}>\\frac{x}{4}'],
    },
    {
      target: '\\frac{x}{4}+1>\\frac{1}{2}',
      eq: ['\\frac{x*4}{4}+1*4>\\frac{1*4}{2}', 'x+4>2', 'x>-2'],
      ne: ['x>-1', 'x≥-2'],
    },
    {
      target: '\\frac{-3}{4}m-\\frac{1}{8} ≤ - \\frac{1}{4}',
      eq: [
        '8*(-\\frac{3}{4}m-\\frac{1}{8}) ≤ - \\frac{1}{4} * 8',
        '8(-\\frac{3}{4}m)-8(\\frac{1}{8})≤ 8(-\\frac{1}{4})',
        '-6m-1≤-2',
        '-6m-1+1≤-2+1',
        'm ≥ \\frac{1}{6}',
      ],
      ne: [
        '8(-\\frac{5}{4}m)-8(\\frac{1}{8})≤ 8(-\\frac{1}{4})',
        '8(-\\frac{3}{4}m)-8(\\frac{2}{8})≤ 8(-\\frac{1}{4})',
      ],
    },
    // multiplied by a negative number, an inequality turns its sign: the side of the solution of its
    // equation it holds on is the side the sign and the coefficient of the variable give
    {
      target: 'x+3>0',
      eq: [
        '-x-3<0',
        '-x<3',
        '\\frac{3x}{4}+\\frac{5x}{6}+\\frac{7x}{3}+\\frac{x}{12}+\\frac{x}{2}+\\frac{27}{2}>0',
      ],
      ne: [
        '-x-3>0',
        '-x>3',
        '-\\frac{3x}{4}-\\frac{5x}{6}-\\frac{7x}{3}-\\frac{x}{12}-\\frac{x}{2}-\\frac{27}{2}>0',
      ],
    },
    {
      target: 'y>0',
      eq: ['3y+5y-2y+4y-y+6y-7y+8y>0'],
      ne: ['3y+5y-2y+4y-y+6y-7y+8y<0', '-y>0'],
    },
    { target: 'y\\ge0', eq: ['-y\\le0'], ne: ['3y+5y-2y+4y-y+6y-7y+8y\\le0'] },
    {
      target: 'x^{3}+x^{2}-2x>0',
      eq: ['-x^{3}-x^{2}+2x<0'],
      ne: ['x^{3}+x^{2}-2x<0', '-x^{3}-x^{2}+2x>0'],
    },
    // nor is an inequality divided by its variable, or multiplied by a denominator with it, whose sign
    // it doesn't know, and a multiple that turns the sign turns the inequality
    { target: 'x^{2}-4>0', eq: ['2x^{2}-8>0', '-2x^{2}+8<0'], ne: ['x-2>0'] },
    { target: 'x^{2}+2x>0', eq: ['2x^{2}+4x>0'], ne: ['x+2>0'] },
    {
      target: '\\frac{x+3}{x-1}>0',
      eq: ['\\frac{x+3}{1-x}<0', '\\frac{2x+6}{2x-2}>0', '\\left(x+3\\right)\\left(x-1\\right)>0'],
      ne: ['x+3>0', '\\frac{x+3}{1-x}>0'],
    },
    { target: '\\frac{1}{x}>2', ne: ['x<\\frac{1}{2}', '1>2x'] },
    // the solutions read from where each side is zero or not defined: 1/x is positive where x is
    { target: '\\frac{1}{x}>0', eq: ['x>0', '\\frac{2}{x}>0'], ne: ['x<0'] },
    { target: '\\frac{1}{x-1}<0', eq: ['x<1'], ne: ['x>1'] },
    // a denominator without real zeros keeps its sign
    { target: '\\frac{x+3}{x^{2}+1}>0', eq: ['x+3>0'] },
    // 2-way inequalities in two variables
    {
      target: '2x+3y≤4+y',
      eq: ['4+y≥2x+3y', 'x+x +3y≤ 2*2 +y', '4x+6y≤8+2y'],
      ne: ['x+y<2', '3x+2y≤4', 'x+4y≤3', '-2x-3y≤-4-y'],
    },
    {
      target: '5.5x + 8y≥100',
      eq: [
        '11x+16y≥200',
        '5.5x + 8y+10≥100+10',
        '5.5x + 8y+z≥100+z',
        '(5.5x + 8y)*2≥100*2',
        '5.5x + 8y -100≥0',
        '(5.5x + 8y)≥100',
      ],
    },
    {
      target: '2x + 3y≥7',
      eq: ['x + 1.5y≥3.5', '3x + 6y≥14-x', '-2x-3y≤-7'],
      ne: ['-2x-3y≥-7', '3x + 6y≤14-x', 'x + 1.5y≤3.5', 'x + 1.5y=3.5'],
    },
  ],
};
