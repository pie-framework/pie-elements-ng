// A symbol with a longer name, such as \theta, \alpha, \text{cm} or f^{-1}, wasn't counted as a variable
// when two equations or inequalities were compared. Only the other variables' coefficients were
// checked, so any number was accepted: `x=7\theta` equalled `x=5\theta` and `A=30\text{cm}^2` equalled
// `A=24\text{cm}^2`. An equation in such a symbol alone, as `2\theta=10`, matched nothing (PIE-1848).
// The spaces at the ends of `\text{ cm }`, and a run of spaces in it, don't change the name.
// Longer names now reach the comparison of one-variable inequalities, which accepted the opposite
// direction for a bound of 0 or below (x<-3 against x>-3, a PIE-1465 known issue); that is fixed too.
export default {
  mode: 'symbolic',
  tests: [
    {
      target: 'x=5\\theta',
      eq: ['5\\theta=x', '2x=10\\theta', 'x-5\\theta=0', '\\frac{x}{5}=\\theta'],
      ne: ['x=7\\theta', 'x=5\\theta+1', 'x=-5\\theta', 'x=5\\alpha', 'y=5\\theta', 'x=5'],
    },
    {
      target: 'x>5\\theta',
      eq: ['2x>10\\theta', '5\\theta<x', 'x-5\\theta>0'],
      ne: ['x>7\\theta', 'x<5\\theta', 'x\\ge5\\theta', '-x>-5\\theta'],
    },
    { target: 'x\\ge5\\theta', ne: ['x\\ge7\\theta'] },
    { target: 'x<5\\theta', ne: ['x<7\\theta'] },
    { target: 'x=5\\alpha\\cdot2', eq: ['x=10\\alpha'], ne: ['x=7\\alpha\\cdot2'] },
    { target: 'y=7\\theta', ne: ['y=7\\theta+1', 'y=7\\theta^2'] },
    {
      target: 'A=24\\text{cm}^2',
      eq: ['2A=48\\text{cm}^2', '24\\text{cm}^2=A', 'A=24\\text{ cm}^2'],
      ne: ['A=30\\text{cm}^2', 'A=24\\text{cm}^3', 'A=24\\text{m}^2', 'A=24'],
    },
    {
      target: 'x=5\\text{cm}',
      eq: ['x=5\\text{ cm}', 'x=5\\ \\text{cm}', 'x=5\\text{cm }'],
      ne: ['x=7\\text{cm}', 'x=5\\text{mm}', 'x=5'],
    },
    { target: 'x>5\\text{cm}', ne: ['x>7\\text{cm}'] },
    { target: '5\\text{cm}', eq: ['5\\text{ cm}'], ne: ['7\\text{cm}', '5\\text{mm}'] },
    // an empty \text{ } is a space, not a variable
    {
      target: 'x=5\\text{cm}',
      eq: ['x=5\\text{ }\\text{cm}', 'x=5\\text{cm}\\text{ }'],
      ne: ['x=7\\text{ }\\text{cm}', 'x=5\\text{ }\\text{mm}'],
    },
    { target: 'x=5', eq: ['x=5\\text{ }', 'x\\text{ }=5'], ne: ['x=6\\text{ }'] },
    { target: '5\\text{cm}', eq: ['5\\text{ }\\text{cm}'], ne: ['7\\text{ }\\text{cm}'] },
    // spaces alone are not the number 1
    { target: 'x=1', ne: ['x=\\text{ }\\text{ }'] },
    { target: '1', ne: ['\\text{ }\\text{ }'] },
    { target: 'x=2', ne: ['x=\\text{ }\\text{ }+1'] },
    // two longer names
    {
      target: '\\text{area}=5\\theta',
      eq: ['2\\text{area}=10\\theta'],
      ne: ['\\text{area}=7\\theta'],
    },
    // an equation or inequality in one longer name
    {
      target: '\\theta=5',
      eq: ['2\\theta=10', '5=\\theta', '\\theta-5=0'],
      ne: ['\\theta=6', 'x=5', '\\alpha=5'],
    },
    { target: '\\theta>5', eq: ['2\\theta>10', '5<\\theta'], ne: ['\\theta>6', '\\theta<5'] },
    { target: '\\theta^2=4', eq: ['2\\theta^2=8'], ne: ['\\theta^2=9'] },
    { target: '1<\\theta<3', eq: ['2<2\\theta<6'], ne: ['1<\\theta<4', '1<x<3'] },
    { target: 'f^{-1}(x)=2x', eq: ['2x=f^{-1}(x)'], ne: ['f^{-1}(x)=3x'] },
    // inequality direction, which longer names now reach: the opposite direction matched when the
    // bound is 0 or below, so x<-3 equalled x>-3 for any variable (PIE-1465)
    { target: 'x>-3', eq: ['-x<3', '2x>-6', '-3<x'], ne: ['x<-3', '-x>3', 'x\\ge-3'] },
    { target: '\\theta>-3', eq: ['-\\theta<3'], ne: ['\\theta<-3', '-\\theta>3'] },
    { target: 'x>0', eq: ['2x>0', '0<x'], ne: ['x<0', '-x>0'] },
    { target: 'x\\ge0', ne: ['x\\le0'] },
    { target: 'x\\le-\\frac{1}{2}', eq: ['2x\\le-1'], ne: ['x\\ge-\\frac{1}{2}'] },
    { target: '-x>3', eq: ['x<-3'], ne: ['x>-3'] },
    { target: 'x>-\\pi', ne: ['x<-\\pi'] },
    { target: 'x<5', eq: ['-x>-5'], ne: ['x>5'] },
    // without a constant term, an equation also has the root 0: \theta^2=\theta is \theta=0 or \theta=1.
    // It was solved as \theta=1, which lost the root 0, for any variable (x^2=x matched x=1)
    { target: '\\theta=1', ne: ['\\theta^2=\\theta'] },
    { target: '\\theta=-1', ne: ['\\theta(\\theta+1)=0'] },
    { target: '\\theta=4', ne: ['2\\theta^2=8\\theta'] },
    { target: '\\theta=3', ne: ['\\theta^2-3\\theta=0'] },
    { target: '\\text{cm}=1', ne: ['\\text{cm}^2=\\text{cm}'] },
    { target: 'x=1', ne: ['x^2=x'] },
    { target: 'x=-1', ne: ['x(x+1)=0'] },
    { target: '\\theta>-1', ne: ['\\theta^2+\\theta>0'] },
    { target: '\\theta>1', ne: ['\\theta^2-\\theta>0'] },
    { target: 'x>-1', ne: ['x^2+x>0'] },
    { target: 'x>0', ne: ['x^2>0'] },
    // with the root 0 on both sides, they still compare
    {
      target: '\\theta^2=\\theta',
      eq: ['2\\theta^2=2\\theta', '\\theta(\\theta-1)=0'],
      ne: ['\\theta^2=2\\theta'],
    },
    { target: 'x^2+x>0', eq: ['2x^2+2x>0'], ne: ['x^2-x>0'] },
    { target: 'x^2=0', eq: ['x=0'] },
    // a constant that cancels to rounding noise is no constant term
    { target: 'x^2+x=0', eq: ['x^2+x+0.1+0.2=0.3'] },
    { target: 'x^2=x', eq: ['x^2+0.1+0.2=x+0.3'], ne: ['\\frac{x-1}{x}=0'] },
    // where a denominator rules out 0, 0 is not a root to lose
    { target: 'x=2', eq: ['\\frac{x^2}{2x}=1'] },
    { target: 'x=1', eq: ['\\frac{x^3}{x}=x'] },
    { target: '\\theta=2', eq: ['\\frac{\\theta^2}{2\\theta}=1'] },
    // a trailing zero, as in 2.0, doesn't change where an equation has a value
    { target: 'x^2=2x', eq: ['x^2=2.0x', '2x^2=4.0x', '4.90x^2=9.8x'], ne: ['x^2=3.0x'] },
    { target: 'x(x-2)=0', eq: ['x^2=2.0x'] },
    { target: '\\theta^2=2\\theta', eq: ['\\theta^2=2.0\\theta'] },
    { target: 'x=2', eq: ['\\frac{x^2}{2.0x}=1'], ne: ['x^2=2.0x'] },
    { target: '\\theta=2', ne: ['\\theta^2=2.0\\theta', '\\theta^2-2.0\\theta=0'] },
    // a whole number before a fraction with a name in it multiplies the fraction, whatever the name's
    // length; only a fraction of numbers makes a mixed number
    {
      target: 's=60\\frac{\\text{mi}}{\\text{h}}',
      eq: ['s=\\frac{60\\text{mi}}{\\text{h}}', 's=60\\cdot\\frac{\\text{mi}}{\\text{h}}'],
      ne: ['s=60+\\frac{\\text{mi}}{\\text{h}}', 's=50\\frac{\\text{mi}}{\\text{h}}'],
    },
    {
      target: 'y=3\\frac{\\theta}{2}',
      eq: ['y=\\frac{3\\theta}{2}', 'y=1.5\\theta', '2y=3\\theta'],
      ne: ['y=3+\\frac{\\theta}{2}', 'y=\\frac{7\\theta}{2}'],
    },
    { target: 'y=3\\frac{x}{2}', eq: ['y=\\frac{3x}{2}'], ne: ['y=3+\\frac{x}{2}'] },
    { target: 'y>3\\frac{\\theta}{2}', eq: ['2y>3\\theta'], ne: ['y>3+\\frac{\\theta}{2}'] },
    { target: '2\\frac{\\pi}{3}', eq: ['\\frac{2\\pi}{3}'], ne: ['2+\\frac{\\pi}{3}'] },
    // the exponent belongs to the fraction, and the number to the exponent, as with 3\ \frac{x}{2}
    { target: 'y=3\\frac{x}{2}^2', eq: ['y=\\frac{3x^2}{4}'], ne: ['y=\\frac{9x^2}{4}'] },
    { target: 'y=x^3\\frac{z}{2}', eq: ['y=\\frac{x^3z}{2}'] },
    {
      target: 'y=3\\frac{1}{2}\\theta',
      eq: ['y=\\frac{7\\theta}{2}', 'y=3.5\\theta'],
      ne: ['y=\\frac{3\\theta}{2}'],
    },
    { target: '\\theta=3\\frac{1}{2}', eq: ['\\theta=3.5'], ne: ['\\theta=1.5'] },
    // the direction of a factored quadratic inequality: x(x+3)<0 is -3<x<0, and x(x+3)>0 is the rest.
    // The minus of -(x(x+3))>0, the form x(x+3)<0 is compared in, was dropped, so the two matched
    {
      target: 'x(x+3)<0',
      eq: [
        'x^2<-3x',
        'x^2+3x<0',
        '0>x(x+3)',
        '-x(x+3)>0',
        'x(-x-3)>0',
        '2x(x+3)<0',
        '-2x(x+3)>0',
        '\\frac{1}{2}x(x+3)<0',
      ],
      ne: [
        'x(x+3)>0',
        'x^2>-3x',
        '-x(x+3)<0',
        '2x(x+3)>0',
        '\\frac{1}{2}x(x+3)>0',
        'x(x+3)\\le0',
        'x(x+5)<0',
      ],
    },
    {
      target: 'x(x+3)\\le0',
      eq: ['x^2\\le-3x', '0\\ge x(x+3)', '-x(x+3)\\ge0', '2x(x+3)\\le0'],
      ne: ['x(x+3)\\ge0', '-x(x+3)\\le0', 'x(x+3)<0'],
    },
    { target: 'x(x-3)<0', eq: ['x^2<3x', 'x(3-x)>0'], ne: ['x(x-3)>0', 'x(3-x)<0'] },
    {
      target: '(x-1)(x+3)<0',
      eq: ['x^2+2x-3<0', '-(x-1)(x+3)>0', '(1-x)(x+3)>0', '2(x-1)(x+3)<0'],
      ne: ['(x-1)(x+3)>0', 'x^2+2x-3>0', '-(x-1)(x+3)<0', '-2(x-1)(x+3)<0', '2(x-1)(x+5)<0'],
    },
    { target: 'x^2+3x<0', ne: ['x^2+5x<0', '(x+3)^2<0'] },
    // multiplying an equation by -1 doesn't change it
    {
      target: 'x(x+3)=0',
      eq: ['-x(x+3)=0', 'x^2=-3x', '0=2x(x+3)', '-x^2-3x=0'],
      ne: ['x(x-3)=0', 'x=-3'],
    },
    { target: '(x-1)(x+3)=0', eq: ['-(x-1)(x+3)=0', '(1-x)(x+3)=0'], ne: ['(x-1)(x-3)=0'] },
    // the same with a longer name
    {
      target: '\\theta(\\theta+3)<0',
      eq: [
        '\\theta^2<-3\\theta',
        '\\theta^2+3\\theta<0',
        '0>\\theta(\\theta+3)',
        '-\\theta(\\theta+3)>0',
        '\\theta(-\\theta-3)>0',
        '2\\theta(\\theta+3)<0',
        '-2\\theta(\\theta+3)>0',
        '\\frac{1}{2}\\theta(\\theta+3)<0',
      ],
      ne: [
        '\\theta(\\theta+3)>0',
        '\\theta^2>-3\\theta',
        '-\\theta(\\theta+3)<0',
        '2\\theta(\\theta+3)>0',
        '\\frac{1}{2}\\theta(\\theta+3)>0',
        '\\theta(\\theta+3)\\le0',
        '\\theta(\\theta+5)<0',
      ],
    },
    {
      target: '\\theta(\\theta+3)\\le0',
      eq: [
        '\\theta^2\\le-3\\theta',
        '0\\ge \\theta(\\theta+3)',
        '-\\theta(\\theta+3)\\ge0',
        '2\\theta(\\theta+3)\\le0',
      ],
      ne: ['\\theta(\\theta+3)\\ge0', '-\\theta(\\theta+3)\\le0', '\\theta(\\theta+3)<0'],
    },
    {
      target: '\\theta(\\theta-3)<0',
      eq: ['\\theta^2<3\\theta', '\\theta(3-\\theta)>0'],
      ne: ['\\theta(\\theta-3)>0', '\\theta(3-\\theta)<0'],
    },
    {
      target: '(\\theta-1)(\\theta+3)<0',
      eq: [
        '\\theta^2+2\\theta-3<0',
        '-(\\theta-1)(\\theta+3)>0',
        '(1-\\theta)(\\theta+3)>0',
        '2(\\theta-1)(\\theta+3)<0',
      ],
      ne: [
        '(\\theta-1)(\\theta+3)>0',
        '\\theta^2+2\\theta-3>0',
        '-(\\theta-1)(\\theta+3)<0',
        '-2(\\theta-1)(\\theta+3)<0',
        '2(\\theta-1)(\\theta+5)<0',
      ],
    },
    { target: '\\theta^2+3\\theta<0', ne: ['\\theta^2+5\\theta<0', '(\\theta+3)^2<0'] },
    {
      target: '\\theta(\\theta+3)=0',
      eq: [
        '-\\theta(\\theta+3)=0',
        '\\theta^2=-3\\theta',
        '0=2\\theta(\\theta+3)',
        '-\\theta^2-3\\theta=0',
      ],
      ne: ['\\theta(\\theta-3)=0', '\\theta=-3'],
    },
    {
      target: '(\\theta-1)(\\theta+3)=0',
      eq: ['-(\\theta-1)(\\theta+3)=0', '(1-\\theta)(\\theta+3)=0'],
      ne: ['(\\theta-1)(\\theta-3)=0'],
    },
    // the constants of quadratic inequalities are compared whatever their size
    {
      target: 'x^2<1000000',
      eq: ['2x^2<2000000', '-3x^2>-3000000', '\\frac{1}{2}x^2<500000', '\\pi x^2<1000000\\pi'],
      ne: ['x^2<1000001', '2x^2<2000001', '-2x^2<-2000000'],
    },
    { target: 'x^2<250000', eq: ['4x^2<1000000'], ne: ['x^2<250001'] },
    { target: '\\theta^2<1000000', eq: ['2\\theta^2<2000000'], ne: ['\\theta^2<1000001'] },
    { target: '3.14r^2<1000000', eq: ['6.28r^2<2000000'], ne: ['3.14r^2<1000001'] },
    { target: 'x^2+x<1000000', eq: ['3x^2+3x<3000000'], ne: ['x^2+x<1000001', '2x^2+x<2000000'] },
    { target: '-2x^2+3000000>0', eq: ['x^2<1500000'], ne: ['-2x^2+3000100>0'] },
    { target: 'x^2<0.0000000001', eq: ['2x^2<0.0000000002'], ne: ['x^2<0.0000000002'] },
    {
      target: '0.0000000001x^2<1',
      eq: ['x^2<10000000000', '0.0000000002x^2<2'],
      ne: ['x^2<10000000001'],
    },
    { target: 'x^2<\\frac{1}{3}', eq: ['3x^2<1'], ne: ['3x^2<1.0000000001'] },
    { target: '9.2x^2+0.11x<100000000', ne: ['4.6x^2+0.05500000055x<50000000'] },
    // a denominator with a variable can change the direction, so it has to be the same on both sides
    { target: '\\frac{2(x^2-4)}{x}>0', eq: ['\\frac{x^2-4}{x}>0'], ne: ['x^2-4>0'] },
  ],
};
