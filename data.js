/* ============================================================
   JEE Arena — Question bank
   Format: { s: subject, c: chapter, lvl: 1|2|3, q: question,
             o: [options], a: index of correct option, e: explanation }
   lvl 1 = warm-up, lvl 2 = JEE Main level, lvl 3 = Advanced / tough
   Add your own questions to the end of the array — the app picks
   them up automatically.
   ============================================================ */
const QUESTIONS = [
  /* ---------------- PHYSICS ---------------- */
  { s:"Physics", c:"Kinematics", lvl:1, q:"A body starts from rest and moves with constant acceleration. Which graph of velocity versus time is correct?",
    o:["A straight line through the origin with positive slope","A parabola opening upward","A horizontal straight line","A straight line with negative slope"], a:0,
    e:"For constant acceleration, v = u + at. With u = 0, v is proportional to t, so the v–t graph is a straight line through the origin." },

  { s:"Physics", c:"Kinematics", lvl:1, q:"A car covers the first half of a distance at 40 km/h and the second half at 60 km/h. Its average speed for the whole journey is:",
    o:["48 km/h","50 km/h","52 km/h","45 km/h"], a:0,
    e:"For equal distances, average speed is the harmonic mean: 2(40)(60)/(40+60) = 4800/100 = 48 km/h." },

  { s:"Physics", c:"Kinematics", lvl:2, q:"A ball is thrown vertically upward with 20 m/s. Taking g = 10 m/s², the total time it takes to return to the thrower's hand is:",
    o:["2 s","3 s","4 s","5 s"], a:2,
    e:"Time up = u/g = 20/10 = 2 s. Total flight time = 2u/g = 4 s." },

  { s:"Physics", c:"Kinematics", lvl:2, q:"A particle moves along the x-axis with x = 2t³ − 3t² + 4t (SI units). Its acceleration at t = 1 s is:",
    o:["4 m/s²","6 m/s²","8 m/s²","12 m/s²"], a:1,
    e:"v = dx/dt = 6t² − 6t + 4, so a = dv/dt = 12t − 6. At t = 1 s, a = 6 m/s²." },

  { s:"Physics", c:"Kinematics", lvl:3, q:"Two stones are dropped from the same point with a time gap of 2 s. The separation between them 3 s after the first is dropped (g = 10 m/s²) is:",
    o:["20 m","30 m","40 m","45 m"], a:2,
    e:"First stone falls for 3 s: 45 m. Second falls for 1 s: 5 m. Separation = 45 − 5 = 40 m. (Relative velocity is constant between the fall times.)" },

  { s:"Physics", c:"Laws of Motion", lvl:1, q:"A body of mass 5 kg is acted upon by a net force of 20 N. Its acceleration is:",
    o:["2 m/s²","4 m/s²","8 m/s²","100 m/s²"], a:1,
    e:"a = F/m = 20/5 = 4 m/s²." },

  { s:"Physics", c:"Laws of Motion", lvl:2, q:"A block of mass 2 kg rests on a rough horizontal surface with μ = 0.5. A horizontal force of 8 N is applied (g = 10 m/s²). The friction force on the block is:",
    o:["8 N","10 N","6 N","Zero"], a:0,
    e:"Limiting friction = μmg = 0.5 × 2 × 10 = 10 N. Since applied force 8 N < 10 N, static friction balances it: 8 N." },

  { s:"Physics", c:"Laws of Motion", lvl:2, q:"A lift of mass 500 kg rises with acceleration 2 m/s² (g = 10 m/s²). The tension in the supporting cable is:",
    o:["5000 N","6000 N","4000 N","7000 N"], a:1,
    e:"T = m(g + a) = 500 × (10 + 2) = 6000 N." },

  { s:"Physics", c:"Laws of Motion", lvl:3, q:"A block slides down a smooth incline of angle 30°. Its acceleration is (g = 10 m/s²):",
    o:["5 m/s²","10 m/s²","5√3 m/s²","Zero"], a:0,
    e:"a = g sin θ = 10 × sin 30° = 5 m/s²." },

  { s:"Physics", c:"Work, Energy & Power", lvl:1, q:"A body of mass 10 kg is moving at 10 m/s. The kinetic energy of the body is:",
    o:["500 J","1000 J","100 J","50 J"], a:0,
    e:"KE = ½mv² = ½ × 10 × 10² = 500 J." },

  { s:"Physics", c:"Work, Energy & Power", lvl:2, q:"A 20 W pump lifts water to a height of 10 m. The mass of water it can raise in 1 minute is (g = 10 m/s²):",
    o:["6 kg","12 kg","20 kg","60 kg"], a:1,
    e:"Work = mgh = Power × time = 20 × 60 = 1200 J. m = 1200/(10 × 10) = 12 kg." },

  { s:"Physics", c:"Work, Energy & Power", lvl:2, q:"A raindrop of mass 1 g falls from rest through 500 m with air resistance doing 3 J of work. Its speed just before hitting the ground is (g = 10 m/s²):",
    o:["about 63 m/s","about 20 m/s","about 100 m/s","about 32 m/s"], a:0,
    e:"Gravitational PE lost = mgh = 0.001 × 10 × 500 = 5 J. Of this, 3 J is lost to air resistance, so KE = 2 J. v = √(2KE/m) = √(4/0.001) = √4000 ≈ 63 m/s." },

  { s:"Physics", c:"Work, Energy & Power", lvl:3, q:"A 2 kg block moving at 6 m/s on a frictionless surface collides head-on and sticks to a stationary 4 kg block. The kinetic energy lost in the collision is:",
    o:["24 J","36 J","12 J","6 J"], a:0,
    e:"Momentum: 2 × 6 = 6v → v = 2 m/s. Initial KE = ½ × 2 × 36 = 36 J; final KE = ½ × 6 × 4 = 12 J. KE lost = 36 − 12 = 24 J." },

  { s:"Physics", c:"Rotational Motion", lvl:2, q:"The moment of inertia of a solid sphere of mass M and radius R about its diameter is:",
    o:["(2/5)MR²","(1/2)MR²","(2/3)MR²","MR²"], a:0,
    e:"For a solid sphere about a diameter, I = (2/5)MR²." },

  { s:"Physics", c:"Rotational Motion", lvl:2, q:"A disc of mass 2 kg and radius 0.5 m rotates about its central axis. Its moment of inertia is:",
    o:["0.25 kg m²","0.5 kg m²","1.0 kg m²","0.125 kg m²"], a:0,
    e:"I = ½MR² = ½ × 2 × 0.25 = 0.25 kg m²." },

  { s:"Physics", c:"Rotational Motion", lvl:3, q:"A solid cylinder rolls without slipping down an incline. The fraction of its total kinetic energy that is rotational is:",
    o:["1/2","1/3","1/4","2/5"], a:1,
    e:"Rotational KE / Total KE = (½Iω²)/(½mv² + ½Iω²). With I = ½mR² and v = ωR, this is (½)/(1 + ½) = 1/3." },

  { s:"Physics", c:"Gravitation", lvl:1, q:"The SI unit of gravitational constant G is:",
    o:["N m² kg⁻²","N m kg⁻²","N m² kg⁻¹","N kg⁻²"], a:0,
    e:"F = Gm1m2/r² gives G units N m² kg⁻²." },

  { s:"Physics", c:"Gravitation", lvl:2, q:"The escape velocity from Earth's surface is about 11.2 km/s. On a planet with twice Earth's mass and twice Earth's radius, the escape velocity would be:",
    o:["11.2 km/s","22.4 km/s","5.6 km/s","15.8 km/s"], a:0,
    e:"vₑ = √(2GM/R). Doubling both M and R multiplies the ratio by 1, so vₑ stays 11.2 km/s." },

  { s:"Physics", c:"Gravitation", lvl:3, q:"A satellite orbits Earth at a height equal to Earth's radius R. Its orbital speed is (g = 9.8 m/s², R = 6400 km):",
    o:["about 5.6 km/s","about 7.9 km/s","about 11.2 km/s","about 3.9 km/s"], a:0,
    e:"v = √(GM/r) with r = 2R: v = √(gR²/2R) = √(gR/2) ≈ √(9.8 × 3.2×10⁶) ≈ 5.6 km/s." },

  { s:"Physics", c:"Thermodynamics", lvl:1, q:"In an isothermal process for an ideal gas, which quantity remains constant?",
    o:["Temperature","Pressure","Volume","Internal energy and temperature"], a:3,
    e:"Isothermal means constant temperature; for an ideal gas internal energy depends only on temperature, so it is also constant." },

  { s:"Physics", c:"Thermodynamics", lvl:2, q:"An ideal gas expands isothermally at 300 K, absorbing 600 J of heat. The work done by the gas is:",
    o:["Zero","600 J","−600 J","1200 J"], a:1,
    e:"For isothermal expansion of an ideal gas, ΔU = 0, so Q = W = 600 J." },

  { s:"Physics", c:"Thermodynamics", lvl:3, q:"The efficiency of a Carnot engine working between 500 K and 300 K is:",
    o:["40%","60%","20%","67%"], a:0,
    e:"η = 1 − T2/T1 = 1 − 300/500 = 0.4 = 40%." },

  { s:"Physics", c:"Waves & Sound", lvl:1, q:"Sound waves in air are:",
    o:["Longitudinal","Transverse","Electromagnetic","Both longitudinal and transverse"], a:0,
    e:"Sound in air propagates as longitudinal compressions and rarefactions." },

  { s:"Physics", c:"Waves & Sound", lvl:2, q:"The speed of a wave is 340 m/s and its frequency is 170 Hz. Its wavelength is:",
    o:["1 m","2 m","0.5 m","4 m"], a:1,
    e:"λ = v/f = 340/170 = 2 m." },

  { s:"Physics", c:"Waves & Sound", lvl:3, q:"A pipe closed at one end has a fundamental frequency of 100 Hz. Its first overtone (next possible frequency) is:",
    o:["200 Hz","300 Hz","150 Hz","400 Hz"], a:1,
    e:"A closed pipe supports odd harmonics only: 100 Hz, 300 Hz, 500 Hz... The next frequency is 300 Hz." },

  { s:"Physics", c:"Electrostatics", lvl:1, q:"The electric field at a distance r from a point charge q is proportional to:",
    o:["1/r","1/r²","1/r³","r²"], a:1,
    e:"E = kq/r², an inverse-square law." },

  { s:"Physics", c:"Electrostatics", lvl:2, q:"Two charges +2 μC and −2 μC are 10 cm apart. The electric potential at the midpoint is:",
    o:["Zero","3.6 × 10⁵ V","1.8 × 10⁵ V","7.2 × 10⁵ V"], a:0,
    e:"Potentials from equal and opposite charges at the midpoint cancel: V = 0." },

  { s:"Physics", c:"Electrostatics", lvl:3, q:"A parallel plate capacitor has capacitance C. If a dielectric of constant K fills the space and the plate separation is doubled, the new capacitance is:",
    o:["KC/2","2KC","KC","KC/4"], a:0,
    e:"C = Kε0A/d. Multiplying K and doubling d gives K·C/2 = KC/2." },

  { s:"Physics", c:"Current Electricity", lvl:1, q:"Three resistors of 6 Ω each are connected in parallel. The equivalent resistance is:",
    o:["18 Ω","6 Ω","2 Ω","3 Ω"], a:2,
    e:"1/R = 1/6 + 1/6 + 1/6 = 3/6 → R = 2 Ω." },

  { s:"Physics", c:"Current Electricity", lvl:2, q:"A 2 Ω resistor carries a current of 3 A for 10 s. The heat produced is:",
    o:["60 J","180 J","120 J","90 J"], a:1,
    e:"H = I²Rt = 9 × 2 × 10 = 180 J." },

  { s:"Physics", c:"Current Electricity", lvl:2, q:"A battery of emf 12 V and internal resistance 1 Ω is connected to a 5 Ω resistor. The terminal voltage is:",
    o:["12 V","10 V","8 V","6 V"], a:1,
    e:"I = 12/6 = 2 A. Terminal voltage = 12 − Ir = 12 − 2 = 10 V." },

  { s:"Physics", c:"Magnetism", lvl:2, q:"A charged particle moves parallel to a uniform magnetic field. The magnetic force on it is:",
    o:["Maximum","Zero","qvB","qvB sin 45°"], a:1,
    e:"F = qvB sin θ. For θ = 0, F = 0." },

  { s:"Physics", c:"Magnetism", lvl:2, q:"A wire of length 0.5 m carrying 4 A is placed perpendicular to a 0.2 T magnetic field. The force on it is:",
    o:["0.4 N","0.8 N","0.2 N","4 N"], a:0,
    e:"F = BIL = 0.2 × 4 × 0.5 = 0.4 N." },

  { s:"Physics", c:"Magnetism", lvl:3, q:"The magnetic field at the centre of a circular coil of radius r with N turns carrying current I is:",
    o:["μ0NI/2r","μ0NI/r","μ0NI/4r","2μ0NI/r"], a:0,
    e:"For a circular loop, B = μ0I/2r; for N turns, B = μ0NI/2r." },

  { s:"Physics", c:"EMI & AC", lvl:2, q:"The magnetic flux through a coil changes from 10 Wb to 2 Wb in 0.4 s. The induced emf is:",
    o:["20 V","8 V","32 V","5 V"], a:0,
    e:"|ε| = ΔΦ/Δt = (10 − 2)/0.4 = 20 V." },

  { s:"Physics", c:"EMI & AC", lvl:3, q:"In an AC circuit with R = 30 Ω and X_L = 40 Ω in series, the power factor is:",
    o:["0.6","0.8","0.75","0.5"], a:0,
    e:"Z = √(30² + 40²) = 50 Ω. Power factor = R/Z = 30/50 = 0.6." },

  { s:"Physics", c:"EMI & AC", lvl:2, q:"The peak value of an AC voltage is 200 V. Its rms value is:",
    o:["200 V","141.4 V","100 V","282.8 V"], a:1,
    e:"V_rms = V0/√2 = 200/1.414 ≈ 141.4 V." },

  { s:"Physics", c:"Optics", lvl:1, q:"A concave mirror forms a real, inverted image of the same size as the object when the object is placed at:",
    o:["The focus","The centre of curvature","Infinity","Between pole and focus"], a:1,
    e:"At the centre of curvature, m = −1: image is real, inverted and the same size." },

  { s:"Physics", c:"Optics", lvl:2, q:"The critical angle for a medium of refractive index √2 is:",
    o:["30°","45°","60°","90°"], a:1,
    e:"sin C = 1/n = 1/√2 → C = 45°." },

  { s:"Physics", c:"Optics", lvl:2, q:"In Young's double-slit experiment, if the separation between the slits is doubled, the fringe width:",
    o:["Doubles","Halves","Remains the same","Becomes four times"], a:1,
    e:"β = λD/d, so doubling d halves the fringe width." },

  { s:"Physics", c:"Optics", lvl:3, q:"Light of wavelength 600 nm in vacuum enters glass of refractive index 1.5. Its wavelength inside the glass is:",
    o:["400 nm","600 nm","900 nm","300 nm"], a:0,
    e:"λ_glass = λ/n = 600/1.5 = 400 nm. Frequency stays the same." },

  { s:"Physics", c:"Modern Physics", lvl:1, q:"The photoelectric effect provides evidence for:",
    o:["Wave nature of light","Particle nature of light","Diffraction of light","Polarisation of light"], a:1,
    e:"Instantaneous emission and the threshold frequency show light behaves as particles (photons)." },

  { s:"Physics", c:"Modern Physics", lvl:2, q:"A photon of energy 5 eV strikes a metal of work function 3 eV. The maximum kinetic energy of the emitted electron is:",
    o:["2 eV","8 eV","3 eV","5 eV"], a:0,
    e:"KE_max = hν − φ = 5 − 3 = 2 eV." },

  { s:"Physics", c:"Modern Physics", lvl:3, q:"The de Broglie wavelength of an electron accelerated through 100 V is closest to:",
    o:["0.12 nm","1.2 nm","12 nm","0.012 nm"], a:0,
    e:"λ = h/√(2meV) ≈ 1.227/√V nm = 1.227/10 ≈ 0.123 nm." },

  { s:"Physics", c:"Modern Physics", lvl:2, q:"In Bohr's model, the radius of the nth orbit of hydrogen is proportional to:",
    o:["n","n²","1/n","1/n²"], a:1,
    e:"rn = 0.53 n² Å, so r ∝ n²." },

  { s:"Physics", c:"Semiconductors", lvl:2, q:"Doping silicon with phosphorus produces:",
    o:["n-type semiconductor","p-type semiconductor","An insulator","An intrinsic semiconductor"], a:0,
    e:"Phosphorus is pentavalent, donating free electrons → n-type." },

  { s:"Physics", c:"Semiconductors", lvl:2, q:"In a p-n junction diode under forward bias:",
    o:["The depletion region widens","The depletion region narrows and current flows easily","No current flows","It acts as an insulator"], a:1,
    e:"Forward bias reduces the barrier and narrows the depletion layer, allowing current." },

  { s:"Physics", c:"Semiconductors", lvl:3, q:"A half-wave rectifier uses one diode. If the input is a 50 Hz AC supply, the ripple frequency of the output is:",
    o:["100 Hz","50 Hz","25 Hz","200 Hz"], a:1,
    e:"A half-wave rectifier passes one half of each cycle, so output ripple frequency equals input frequency: 50 Hz." },

  /* ---------------- CHEMISTRY ---------------- */
  { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:1, q:"The number of moles present in 36 g of water (H2O) is:",
    o:["1","2","3","0.5"], a:1,
    e:"Molar mass of water = 18 g/mol. 36/18 = 2 moles." },

  { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:2, q:"The number of atoms present in 0.5 mol of O2 is: (N_A = 6.022 × 10²³)",
    o:["3.011 × 10²³","6.022 × 10²³","1.204 × 10²⁴","3.011 × 10²⁴"], a:1,
    e:"0.5 mol O2 = 0.5 × 6.022×10²³ molecules. Each molecule has 2 atoms → 6.022×10²³ atoms." },

  { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:2, q:"The volume occupied by 2 moles of an ideal gas at STP is:",
    o:["22.4 L","44.8 L","11.2 L","67.2 L"], a:1,
    e:"At STP, 1 mol occupies 22.4 L, so 2 mol occupy 44.8 L." },

  { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:3, q:"The molarity of a solution containing 4 g of NaOH in 500 mL of solution is: (M_NaOH = 40)",
    o:["0.1 M","0.2 M","0.4 M","0.5 M"], a:1,
    e:"Moles = 4/40 = 0.1. Molarity = 0.1/0.5 L = 0.2 M." },

  { s:"Chemistry", c:"Atomic Structure", lvl:1, q:"The maximum number of electrons in a shell with principal quantum number n = 3 is:",
    o:["8","18","32","10"], a:1,
    e:"Maximum electrons = 2n² = 2 × 9 = 18." },

  { s:"Chemistry", c:"Atomic Structure", lvl:2, q:"Which of the following sets of quantum numbers is NOT allowed?",
    o:["n = 2, l = 1, m = 0","n = 3, l = 2, m = −2","n = 2, l = 2, m = 0","n = 1, l = 0, m = 0"], a:2,
    e:"l must be less than n. For n = 2, l can only be 0 or 1, so l = 2 is impossible." },

  { s:"Chemistry", c:"Atomic Structure", lvl:2, q:"The number of radial nodes in a 3s orbital is:",
    o:["0","1","2","3"], a:2,
    e:"Radial nodes = n − l − 1 = 3 − 0 − 1 = 2." },

  { s:"Chemistry", c:"Atomic Structure", lvl:3, q:"The energy of the electron in the ground state of hydrogen is −13.6 eV. Its energy in the n = 2 state is:",
    o:["−3.4 eV","−6.8 eV","−1.51 eV","−13.6 eV"], a:0,
    e:"En = −13.6/n² eV = −13.6/4 = −3.4 eV." },

  { s:"Chemistry", c:"Periodic Table", lvl:1, q:"Which of the following elements has the largest atomic radius?",
    o:["Li","Na","K","Rb"], a:3,
    e:"Atomic radius increases down a group, so Rb (Group 1, period 5) is largest among them." },

  { s:"Chemistry", c:"Periodic Table", lvl:2, q:"Which of the following has the highest first ionisation enthalpy?",
    o:["Na","Mg","Al","Si"], a:3,
    e:"Along period 3, ionisation enthalpy generally increases: Na < Mg > Al < Si, so Si is highest here." },

  { s:"Chemistry", c:"Periodic Table", lvl:2, q:"Which element shows the most metallic character?",
    o:["Na","Mg","Al","Cl"], a:0,
    e:"Metallic character decreases across a period, so Na (leftmost) is the most metallic." },

  { s:"Chemistry", c:"Periodic Table", lvl:3, q:"The correct order of electron gain enthalpy (more negative to less negative) for F, Cl, Br is:",
    o:["Cl > F > Br","F > Cl > Br","Br > Cl > F","F > Br > Cl"], a:0,
    e:"Cl has the most negative electron gain enthalpy (−349 kJ/mol), followed by F (−328) due to small size and electron repulsion, then Br (−325)." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:1, q:"The shape of the methane (CH4) molecule is:",
    o:["Square planar","Tetrahedral","Trigonal planar","Pyramidal"], a:1,
    e:"Four bonding pairs around carbon with no lone pairs give a tetrahedral shape, bond angle 109.5°." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:2, q:"The hybridisation of the carbon atom in ethyne (C2H2) is:",
    o:["sp³","sp²","sp","sp³d"], a:2,
    e:"Each carbon is bonded to two atoms with a triple bond, giving sp hybridisation and a linear molecule." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:2, q:"Which molecule has a net dipole moment of zero?",
    o:["H2O","NH3","CO2","HCl"], a:2,
    e:"CO2 is linear and symmetric; the two C=O dipoles cancel, giving zero dipole moment." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:3, q:"The bond order of the O2⁺ ion is:",
    o:["2.5","2","1.5","3"], a:0,
    e:"O2 has bond order 2 with 2 electrons in π* orbitals. Removing one (O2⁺) gives bond order 2.5 and a stronger bond." },

  { s:"Chemistry", c:"Thermodynamics", lvl:1, q:"Which of the following is a state function?",
    o:["Heat","Work","Enthalpy","Path"], a:2,
    e:"Enthalpy depends only on the current state of the system. Heat and work are path functions." },

  { s:"Chemistry", c:"Thermodynamics", lvl:2, q:"For an exothermic reaction, the sign of ΔH is:",
    o:["Positive","Negative","Zero","Undefined"], a:1,
    e:"Exothermic reactions release heat, so ΔH < 0." },

  { s:"Chemistry", c:"Thermodynamics", lvl:2, q:"ΔG for a spontaneous process at constant T and P must be:",
    o:["Positive","Zero","Negative","Always positive"], a:2,
    e:"Spontaneity requires ΔG < 0 (ΔG = ΔH − TΔS)." },

  { s:"Chemistry", c:"Thermodynamics", lvl:3, q:"For a reaction, ΔH = 40 kJ/mol and ΔS = 100 J/(mol·K). The reaction becomes spontaneous above a temperature of:",
    o:["400 K","300 K","250 K","200 K"], a:0,
    e:"ΔG = 0 at T = ΔH/ΔS = 40000/100 = 400 K. Above this, ΔG < 0." },

  { s:"Chemistry", c:"Chemical Kinetics", lvl:1, q:"The rate constant of a reaction has units mol L⁻¹ s⁻¹. The order of the reaction is:",
    o:["Zero","First","Second","Third"], a:0,
    e:"Units of k are mol¹⁻ⁿ Lⁿ⁻¹ s⁻¹. Matching gives n = 0." },

  { s:"Chemistry", c:"Chemical Kinetics", lvl:2, q:"The half-life of a first-order reaction is independent of:",
    o:["Rate constant","Initial concentration","Temperature","Nature of reactants"], a:1,
    e:"t1/2 = 0.693/k, so it does not depend on initial concentration." },

  { s:"Chemistry", c:"Chemical Kinetics", lvl:2, q:"For a first-order reaction with rate constant k = 0.0693 min⁻¹, the half-life is:",
    o:["5 min","10 min","20 min","15 min"], a:1,
    e:"t1/2 = 0.693/k = 0.693/0.0693 = 10 min." },

  { s:"Chemistry", c:"Chemical Kinetics", lvl:3, q:"A first-order reaction is 50% complete in 20 minutes. What percentage is complete in 60 minutes?",
    o:["75%","87.5%","90%","99%"], a:1,
    e:"60 min = 3 half-lives. Remaining fraction = (1/2)³ = 1/8, so 87.5% has reacted." },

  { s:"Chemistry", c:"Equilibrium", lvl:1, q:"For the reaction N2 + 3H2 ⇌ 2NH3, the equilibrium constant Kc is written as:",
    o:["[NH3]²/([N2][H2]³)","[N2][H2]³/[NH3]²","[NH3]/([N2][H2])","[NH3]²/([N2][H2])"], a:0,
    e:"Kc = [products]^stoich / [reactants]^stoich with the balanced equation's coefficients." },

  { s:"Chemistry", c:"Equilibrium", lvl:2, q:"Which factor does NOT change the value of the equilibrium constant?",
    o:["Temperature","Pressure","Catalyst and pressure","Adding reactant"], a:2,
    e:"K depends only on temperature. Pressure, catalysts and concentrations shift equilibrium but not K." },

  { s:"Chemistry", c:"Equilibrium", lvl:2, q:"The pH of a 0.001 M HCl solution is:",
    o:["1","2","3","11"], a:2,
    e:"pH = −log[H⁺] = −log(10⁻³) = 3." },

  { s:"Chemistry", c:"Equilibrium", lvl:3, q:"The pH of a 0.1 M acetic acid solution (Ka = 1.8 × 10⁻⁵) is approximately:",
    o:["2.87","4.74","1.00","3.00"], a:0,
    e:"[H⁺] = √(Ka·C) = √(1.8×10⁻⁶) ≈ 1.34×10⁻³. pH = −log(1.34×10⁻³) ≈ 2.87." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:1, q:"The oxidation number of Mn in KMnO4 is:",
    o:["+4","+7","+2","+6"], a:1,
    e:"K is +1, O is −2 each: 1 + x − 8 = 0 → x = +7." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:2, q:"The oxidation number of Cr in K2Cr2O7 is:",
    o:["+3","+6","+7","+2"], a:1,
    e:"K is +1, O is −2: 2(1) + 2x + 7(−2) = 0 → 2x = 12 → x = +6." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:2, q:"A gas X is liberated at the cathode during the electrolysis of acidified water. X is:",
    o:["Oxygen","Hydrogen","Chlorine","Nitrogen"], a:1,
    e:"H⁺ ions are reduced at the cathode: 2H⁺ + 2e⁻ → H2." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:3, q:"The correct order of oxidising power is:",
    o:["MnO4⁻ > Cr2O7²⁻ > Fe³⁺","Fe³⁺ > MnO4⁻ > Cr2O7²⁻","Cr2O7²⁻ > MnO4⁻ > Fe³⁺","Fe³⁺ > Cr2O7²⁻ > MnO4⁻"], a:0,
    e:"Standard reduction potentials: MnO4⁻ (+1.51 V) > Cr2O7²⁻ (+1.33 V) > Fe³⁺ (+0.77 V), so that is the order of oxidising power." },

  { s:"Chemistry", c:"p-Block Elements", lvl:1, q:"Which of the following is the most electronegative element?",
    o:["Oxygen","Fluorine","Nitrogen","Chlorine"], a:1,
    e:"Fluorine is the most electronegative element on the Pauling scale (~4.0)." },

  { s:"Chemistry", c:"p-Block Elements", lvl:2, q:"The strongest reducing agent among the given options is:",
    o:["H2O","H2S","H2Se","H2Te"], a:3,
    e:"Bond length increases down the group so the H–X bond weakens; H2Te releases H⁺ most easily and is the strongest reducing agent." },

  { s:"Chemistry", c:"p-Block Elements", lvl:2, q:"Bleaching powder contains:",
    o:["Ca(OCl)2","CaOCl2","CaCl2","Ca(OH)2"], a:1,
    e:"Bleaching powder is calcium hypochlorite / calcium oxychloride, CaOCl2." },

  { s:"Chemistry", c:"p-Block Elements", lvl:3, q:"Which oxide is amphoteric in nature?",
    o:["Al2O3","Na2O","CO2","SO2"], a:0,
    e:"Al2O3 reacts with both acids and bases, so it is amphoteric." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:1, q:"The electronic configuration of Cr (Z = 24) is:",
    o:["[Ar] 3d⁴ 4s²","[Ar] 3d⁵ 4s¹","[Ar] 3d⁶ 4s⁰","[Ar] 3d³ 4s²"], a:1,
    e:"Half-filled stability gives Cr: [Ar] 3d⁵ 4s¹." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:2, q:"The oxidation state of Fe in [Fe(CN)6]³⁻ is:",
    o:["+2","+3","+6","−3"], a:1,
    e:"CN⁻ carries −1 each: x + 6(−1) = −3 → x = +3." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:2, q:"Which of the following complexes is expected to be coloured?",
    o:["[Cu(NH3)4]²⁺","[Zn(NH3)4]²⁺","[Ag(NH3)2]⁺","[Ca(H2O)6]²⁺"], a:0,
    e:"Cu²⁺ has an incomplete d subshell (d⁹) enabling d–d transitions; Zn²⁺ (d¹⁰) and the others are colourless." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:3, q:"In the complex [Co(NH3)5Cl]Cl2, the number of ionisable chloride ions is:",
    o:["1","2","3","0"], a:1,
    e:"Two Cl⁻ are outside the coordination sphere (ionisable); the one inside the sphere is not ionised." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:1, q:"The general formula of alkenes is:",
    o:["CnH2n+2","CnH2n","CnH2n-2","CnH2n+1"], a:1,
    e:"Alkenes have one double bond, giving CnH2n." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"Which of the following is an electrophile?",
    o:["NH3","H2O","AlCl3","OH⁻"], a:2,
    e:"AlCl3 is electron-deficient (Lewis acid) and acts as an electrophile in Friedel–Crafts reactions." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"The hybridisation of each carbon in benzene is:",
    o:["sp³","sp²","sp","sp³d"], a:1,
    e:"Each carbon in benzene is bonded to three atoms in a planar hexagonal ring → sp²." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:3, q:"Which carbocation is most stable?",
    o:["CH3⁺","CH3CH2⁺","(CH3)2CH⁺","(CH3)3C⁺"], a:3,
    e:"The tert-butyl cation is stabilised by the maximum hyperconjugation (+I effect) from three methyl groups." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"The IUPAC name of CH3–CH(OH)–CH3 is:",
    o:["Propan-1-ol","Propan-2-ol","Propanal","Propanone"], a:1,
    e:"Three-carbon chain with OH on the middle carbon → propan-2-ol." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:3, q:"Which of the following is most acidic?",
    o:["Ethanol","Phenol","Acetic acid","Ethane"], a:2,
    e:"The carboxylate ion is resonance-stabilised, making acetic acid (pKa ≈ 4.76) more acidic than phenol (≈10) and ethanol (≈16)." },

  { s:"Chemistry", c:"Biomolecules & Everyday Chemistry", lvl:2, q:"Which of the following is a reducing sugar?",
    o:["Sucrose","Glucose","Starch","Cellulose"], a:1,
    e:"Glucose has a free aldehydic group, so it reduces Fehling's and Tollens' reagents. Sucrose is non-reducing." },

  { s:"Chemistry", c:"Biomolecules & Everyday Chemistry", lvl:2, q:"The main constituent of honey that makes it sweet is:",
    o:["Sucrose","Fructose","Lactose","Maltose"], a:1,
    e:"Honey contains mainly fructose and glucose, with fructose being the sweeter component." },

  { s:"Chemistry", c:"Biomolecules & Everyday Chemistry", lvl:3, q:"Which of the following is an example of a cationic detergent?",
    o:["Sodium lauryl sulphate","Cetyltrimethylammonium bromide","Sodium stearate","Triton X-100"], a:1,
    e:"CTAB (cetyltrimethylammonium bromide) has a quaternary ammonium cation as its head group, making it a cationic detergent." },

  /* ---------------- MATHEMATICS ---------------- */
  { s:"Maths", c:"Sets & Relations", lvl:1, q:"If A has 3 elements and B has 2 elements, the number of functions from A to B is:",
    o:["6","8","9","5"], a:1,
    e:"Each of the 3 elements of A has 2 choices in B: 2³ = 8." },

  { s:"Maths", c:"Sets & Relations", lvl:2, q:"The number of subsets of a set with 4 elements is:",
    o:["8","12","16","24"], a:2,
    e:"A set with n elements has 2ⁿ subsets: 2⁴ = 16." },

  { s:"Maths", c:"Sets & Relations", lvl:3, q:"The number of equivalence relations on the set {1, 2, 3} containing (1, 2) is:",
    o:["1","2","3","4"], a:1,
    e:"Equivalence relations containing (1,2) must contain (2,1): either {(1,1),(2,2),(3,3),(1,2),(2,1)} or the universal relation. So 2." },

  { s:"Maths", c:"Trigonometry", lvl:1, q:"The value of sin²30° + cos²30° is:",
    o:["0","1/2","1","2"], a:2,
    e:"By the Pythagorean identity, sin²θ + cos²θ = 1 for any θ." },

  { s:"Maths", c:"Trigonometry", lvl:2, q:"The value of sin 15° is:",
    o:["(√6 − √2)/4","(√6 + √2)/4","(√3 − 1)/2","1/2"], a:0,
    e:"sin(45° − 30°) = sin45·cos30 − cos45·sin30 = (√6 − √2)/4." },

  { s:"Maths", c:"Trigonometry", lvl:2, q:"The number of solutions of sin 2θ = 1 in the interval [0, 2π] is:",
    o:["1","2","3","4"], a:1,
    e:"2θ = π/2 or 5π/2 in [0, 4π] give θ = π/4 and 5π/4: two solutions." },

  { s:"Maths", c:"Trigonometry", lvl:3, q:"The value of tan⁻¹(1/2) + tan⁻¹(1/3) is:",
    o:["π/4","π/6","π/3","π/2"], a:0,
    e:"tan⁻¹(a) + tan⁻¹(b) = tan⁻¹((a+b)/(1−ab)); (1/2+1/3)/(1−1/6) = (5/6)/(5/6) = 1 → π/4." },

  { s:"Maths", c:"Complex Numbers", lvl:1, q:"The modulus of z = 3 + 4i is:",
    o:["7","5","25","√7"], a:1,
    e:"|z| = √(3² + 4²) = √25 = 5." },

  { s:"Maths", c:"Complex Numbers", lvl:2, q:"The value of i¹⁰⁰ is:",
    o:["i","−1","1","−i"], a:2,
    e:"Powers of i cycle every 4; 100 is divisible by 4, so i¹⁰⁰ = 1." },

  { s:"Maths", c:"Complex Numbers", lvl:3, q:"If z = (1 + i)/(1 − i), then z² is:",
    o:["1","−1","i","−i"], a:1,
    e:"(1+i)/(1−i) = i (multiply by conjugate) → z = i, so z² = −1." },

  { s:"Maths", c:"Sequences & Series", lvl:1, q:"The sum of the first 10 natural numbers is:",
    o:["45","55","100","50"], a:1,
    e:"Sum = n(n+1)/2 = 10 × 11/2 = 55." },

  { s:"Maths", c:"Sequences & Series", lvl:2, q:"If the 3rd term of an AP is 7 and the 7th term is 19, the common difference is:",
    o:["2","3","4","6"], a:1,
    e:"a7 − a3 = 4d = 12 → d = 3." },

  { s:"Maths", c:"Sequences & Series", lvl:2, q:"The sum of the infinite GP 1 + 1/3 + 1/9 + ... is:",
    o:["3/2","2","3","9/2"], a:0,
    e:"S = a/(1 − r) = 1/(1 − 1/3) = 3/2." },

  { s:"Maths", c:"Sequences & Series", lvl:3, q:"The sum of the series 1² + 2² + ... + 10² is:",
    o:["385","375","395","400"], a:0,
    e:"Σn² = n(n+1)(2n+1)/6 = 10 × 11 × 21/6 = 385." },

  { s:"Maths", c:"Permutations & Combinations", lvl:1, q:"The value of 5! is:",
    o:["120","60","24","100"], a:0,
    e:"5! = 5 × 4 × 3 × 2 × 1 = 120." },

  { s:"Maths", c:"Permutations & Combinations", lvl:2, q:"The number of ways of arranging the letters of the word LEVEL is:",
    o:["30","60","120","20"], a:0,
    e:"LEVEL has 5 letters with L twice and E twice: 5!/(2!2!) = 120/4 = 30." },

  { s:"Maths", c:"Permutations & Combinations", lvl:2, q:"The number of ways to choose a committee of 3 from 8 people is:",
    o:["56","24","336","512"], a:0,
    e:"C(8,3) = 8!/(3!5!) = 56." },

  { s:"Maths", c:"Permutations & Combinations", lvl:3, q:"The value of C(n, 2) = 45. The value of n is:",
    o:["9","10","11","8"], a:1,
    e:"n(n−1)/2 = 45 → n² − n − 90 = 0 → n = 10." },

  { s:"Maths", c:"Binomial Theorem", lvl:1, q:"The number of terms in the expansion of (x + y)⁵ is:",
    o:["5","6","7","25"], a:1,
    e:"(x + y)ⁿ has n + 1 terms: 5 + 1 = 6." },

  { s:"Maths", c:"Binomial Theorem", lvl:2, q:"The coefficient of x³ in the expansion of (1 + x)⁶ is:",
    o:["15","20","10","6"], a:1,
    e:"Coefficient = C(6,3) = 20." },

  { s:"Maths", c:"Binomial Theorem", lvl:3, q:"The middle term in the expansion of (x + 2)⁴ is:",
    o:["T3 = 24x²","T2 = 8x³","T4 = 32x","T3 = 12x²"], a:0,
    e:"For n = 4, the middle term is T3 = C(4,2)·x²·2² = 6 × 4x² = 24x²." },

  { s:"Maths", c:"Straight Lines", lvl:1, q:"The slope of the line 3x − 4y + 5 = 0 is:",
    o:["3/4","−3/4","4/3","−4/3"], a:0,
    e:"Rewrite as y = (3/4)x + 5/4, so slope = 3/4." },

  { s:"Maths", c:"Straight Lines", lvl:2, q:"The distance of the point (3, 4) from the origin is:",
    o:["5","7","12","25"], a:0,
    e:"d = √(3² + 4²) = 5." },

  { s:"Maths", c:"Straight Lines", lvl:2, q:"The angle between the lines y = x and y = −x is:",
    o:["45°","60°","90°","30°"], a:2,
    e:"Slopes are 1 and −1; product = −1, so lines are perpendicular: 90°." },

  { s:"Maths", c:"Straight Lines", lvl:3, q:"The point of intersection of the lines x + y = 5 and x − y = 1 is:",
    o:["(3, 2)","(2, 3)","(4, 1)","(1, 4)"], a:0,
    e:"Add: 2x = 6 → x = 3; then y = 2." },

  { s:"Maths", c:"Conic Sections", lvl:1, q:"The eccentricity of a circle is:",
    o:["1","0","< 1","∞"], a:1,
    e:"A circle is the locus with e = 0." },

  { s:"Maths", c:"Conic Sections", lvl:2, q:"The focus of the parabola y² = 12x is:",
    o:["(3, 0)","(0, 3)","(6, 0)","(12, 0)"], a:0,
    e:"Compare with y² = 4ax: 4a = 12 → a = 3, focus (a, 0) = (3, 0)." },

  { s:"Maths", c:"Conic Sections", lvl:2, q:"The eccentricity of the ellipse x²/25 + y²/9 = 1 is:",
    o:["3/5","4/5","5/4","9/25"], a:1,
    e:"a = 5, b = 3, so e = √(1 − b²/a²) = √(16/25) = 4/5." },

  { s:"Maths", c:"Conic Sections", lvl:3, q:"The length of the latus rectum of the hyperbola x²/9 − y²/16 = 1 is:",
    o:["16/3","32/3","3/16","9/16"], a:1,
    e:"Latus rectum = 2b²/a = 2 × 16/3 = 32/3." },

  { s:"Maths", c:"Limits & Continuity", lvl:1, q:"The value of lim(x→0) sin x / x is:",
    o:["0","1","∞","Does not exist"], a:1,
    e:"This is a standard limit: lim(x→0) sin x / x = 1." },

  { s:"Maths", c:"Limits & Continuity", lvl:2, q:"The value of lim(x→0) (eˣ − 1)/x is:",
    o:["0","1","e","∞"], a:1,
    e:"Standard limit: the derivative of eˣ at 0 is 1, so the limit is 1." },

  { s:"Maths", c:"Limits & Continuity", lvl:2, q:"The value of lim(x→∞) (3x² + 2x)/(x² + 1) is:",
    o:["0","1","3","∞"], a:2,
    e:"Divide by x²: (3 + 2/x)/(1 + 1/x²) → 3/1 = 3." },

  { s:"Maths", c:"Limits & Continuity", lvl:3, q:"The function f(x) = |x| is:",
    o:["Continuous and differentiable at x = 0","Continuous but not differentiable at x = 0","Neither continuous nor differentiable at 0","Differentiable but not continuous at 0"], a:1,
    e:"|x| is continuous at 0, but the left and right derivatives are −1 and +1, so it is not differentiable there." },

  { s:"Maths", c:"Differentiation", lvl:1, q:"The derivative of sin x with respect to x is:",
    o:["cos x","−cos x","sin x","−sin x"], a:0,
    e:"d(sin x)/dx = cos x." },

  { s:"Maths", c:"Differentiation", lvl:2, q:"The derivative of x²eˣ is:",
    o:["2xeˣ","x²eˣ + 2xeˣ","2xeˣ + eˣ","x eˣ"], a:1,
    e:"Product rule: 2x·eˣ + x²·eˣ = xeˣ(2 + x)." },

  { s:"Maths", c:"Differentiation", lvl:2, q:"The derivative of ln(sin x) is:",
    o:["cot x","tan x","cosec x","sec x"], a:0,
    e:"Chain rule: (1/sin x)·cos x = cot x." },

  { s:"Maths", c:"Differentiation", lvl:3, q:"If y = xˣ (x > 0), then dy/dx is:",
    o:["xˣ (1 + ln x)","xˣ ln x","x·xˣ⁻¹","xˣ / ln x"], a:0,
    e:"ln y = x ln x → (1/y)·dy/dx = ln x + 1 → dy/dx = xˣ(1 + ln x)." },

  { s:"Maths", c:"Application of Derivatives", lvl:1, q:"For f(x) = x² − 4x, the critical point is at x =",
    o:["2","−2","4","0"], a:0,
    e:"f′(x) = 2x − 4 = 0 → x = 2." },

  { s:"Maths", c:"Application of Derivatives", lvl:2, q:"The maximum value of f(x) = −x² + 6x − 5 is:",
    o:["4","3","5","6"], a:0,
    e:"f′(x) = −2x + 6 = 0 → x = 3. f(3) = −9 + 18 − 5 = 4 (and f″ = −2 < 0, a maximum)." },

  { s:"Maths", c:"Application of Derivatives", lvl:2, q:"The slope of the tangent to y = x² at x = 2 is:",
    o:["2","4","8","1"], a:1,
    e:"dy/dx = 2x; at x = 2 the slope is 4." },

  { s:"Maths", c:"Application of Derivatives", lvl:3, q:"The function f(x) = x³ − 3x is increasing on:",
    o:["(−∞, −1) ∪ (1, ∞)","(−1, 1)","(−∞, ∞)","(0, ∞)"], a:0,
    e:"f′(x) = 3x² − 3 = 3(x−1)(x+1) > 0 for x < −1 or x > 1." },

  { s:"Maths", c:"Integration", lvl:1, q:"∫ 1/x dx is:",
    o:["ln|x| + C","x²/2 + C","−1/x² + C","eˣ + C"], a:0,
    e:"The standard integral is ln|x| + C." },

  { s:"Maths", c:"Integration", lvl:2, q:"The value of ∫0¹ x² dx is:",
    o:["1/3","1/2","1","2/3"], a:0,
    e:"[x³/3]0¹ = 1/3." },

  { s:"Maths", c:"Integration", lvl:2, q:"The value of ∫0^(π/2) sin x dx is:",
    o:["1","0","2","π/2"], a:0,
    e:"[−cos x]0^(π/2) = 0 − (−1) = 1." },

  { s:"Maths", c:"Integration", lvl:3, q:"The value of ∫0¹ 1/(1 + x²) dx is:",
    o:["π/4","π/2","1","π"], a:0,
    e:"[tan⁻¹x]0¹ = tan⁻¹1 − tan⁻¹0 = π/4." },

  { s:"Maths", c:"Differential Equations", lvl:1, q:"The order of the differential equation d²y/dx² + 3 dy/dx + 2y = 0 is:",
    o:["1","2","3","0"], a:1,
    e:"Order is the highest derivative present: 2." },

  { s:"Maths", c:"Differential Equations", lvl:2, q:"The general solution of dy/dx = 3y is:",
    o:["y = Ce^(3x)","y = 3x + C","y = Ce^(−3x)","y = C x³"], a:0,
    e:"Separating variables: dy/y = 3 dx → ln y = 3x + C′ → y = Ce^(3x)." },

  { s:"Maths", c:"Differential Equations", lvl:3, q:"The integrating factor of dy/dx + y/x = x² is:",
    o:["x","1/x","eˣ","x²"], a:0,
    e:"IF = e^∫(1/x)dx = e^(ln x) = x." },

  { s:"Maths", c:"Vectors", lvl:1, q:"The magnitude of the vector 3î + 4ĵ is:",
    o:["5","7","12","25"], a:0,
    e:"|v| = √(3² + 4²) = 5." },

  { s:"Maths", c:"Vectors", lvl:2, q:"The dot product of (î + ĵ) and (î − ĵ) is:",
    o:["0","1","2","−1"], a:0,
    e:"1 − 1 = 0; the vectors are perpendicular." },

  { s:"Maths", c:"Vectors", lvl:2, q:"If a·b = 0 and |a| = 2, |b| = 3, the angle between the vectors is:",
    o:["0°","45°","90°","180°"], a:2,
    e:"a·b = |a||b| cos θ = 0 → cos θ = 0 → θ = 90°." },

  { s:"Maths", c:"Vectors", lvl:3, q:"The area of the parallelogram whose adjacent sides are a = 2î and b = 3ĵ is:",
    o:["6 sq units","5 sq units","1 sq unit","12 sq units"], a:0,
    e:"Area = |a × b| = |(2î) × (3ĵ)| = 6|k̂| = 6." },

  { s:"Maths", c:"3D Geometry", lvl:1, q:"The distance of the point (1, 2, 3) from the origin is:",
    o:["√14","14","√6","6"], a:0,
    e:"d = √(1 + 4 + 9) = √14." },

  { s:"Maths", c:"3D Geometry", lvl:2, q:"The direction cosines of the x-axis are:",
    o:["(1, 1, 1)","(1, 0, 0)","(0, 1, 0)","(0, 0, 1)"], a:1,
    e:"The x-axis makes 0° with itself and 90° with y and z axes: (1, 0, 0)." },

  { s:"Maths", c:"3D Geometry", lvl:3, q:"The shortest distance between the skew lines is given by:",
    o:["|(a2 − a1)·(b1 × b2)| / |b1 × b2|","|(a2 − a1)·(b1 × b2)|","|(a1 − a2) × (b1 − b2)|","|b1 × b2|"], a:0,
    e:"The shortest distance between skew lines is the projection of the joining vector (a2 − a1) onto the common normal (b1 × b2)." },

  { s:"Maths", c:"Probability", lvl:1, q:"The probability of getting a head when a fair coin is tossed once is:",
    o:["1/4","1/2","1","0"], a:1,
    e:"One favourable outcome out of two equally likely: 1/2." },

  { s:"Maths", c:"Probability", lvl:2, q:"The probability of getting a sum of 7 when two fair dice are thrown is:",
    o:["1/6","1/12","5/36","1/36"], a:0,
    e:"6 favourable pairs out of 36: 6/36 = 1/6." },

  { s:"Maths", c:"Probability", lvl:2, q:"If P(A) = 0.4, P(B) = 0.5 and A and B are independent, P(A ∩ B) is:",
    o:["0.2","0.9","0.1","0.45"], a:0,
    e:"For independent events, P(A ∩ B) = P(A)P(B) = 0.4 × 0.5 = 0.2." },

  { s:"Maths", c:"Probability", lvl:3, q:"Two cards are drawn without replacement from a deck of 52. The probability that both are aces is:",
    o:["1/221","1/169","1/13","4/663"], a:0,
    e:"(4/52) × (3/51) = 12/2652 = 1/221." },

  { s:"Maths", c:"Statistics", lvl:1, q:"The mean of 2, 4, 6, 8, 10 is:",
    o:["5","6","7","8"], a:1,
    e:"Sum = 30, count = 5: mean = 6." },

  { s:"Maths", c:"Statistics", lvl:2, q:"The variance of the data 2, 4, 6, 8 is:",
    o:["5","4","6","3"], a:0,
    e:"Mean = 5. Squared deviations: 9, 1, 1, 9 → 20/4 = 5." },

  { s:"Maths", c:"Statistics", lvl:3, q:"If the mean of 5 observations is 10 and one observation 15 is removed, the mean of the remaining observations is:",
    o:["8.75","9.0","8.5","9.5"], a:0,
    e:"Sum = 50; new sum = 35 with 4 observations → 35/4 = 8.75." },

  { s:"Maths", c:"Matrices & Determinants", lvl:2, q:"The determinant of the matrix [[3, 4], [2, 5]] is:",
    o:["7","23","−7","15"], a:0,
    e:"ad − bc = 15 − 8 = 7." },

  { s:"Maths", c:"Matrices & Determinants", lvl:2, q:"If A is a 3 × 3 matrix with |A| = 4, then |2A| is:",
    o:["8","16","32","4"], a:2,
    e:"|kA| = kⁿ|A| for an n×n matrix: 2³ × 4 = 32." },

  { s:"Maths", c:"Matrices & Determinants", lvl:3, q:"A square matrix A is invertible if and only if:",
    o:["|A| ≠ 0","|A| = 0","A is symmetric","A is skew-symmetric"], a:0,
    e:"A⁻¹ = adj(A)/|A| exists only when |A| ≠ 0." },

  { s:"Maths", c:"Matrices & Determinants", lvl:2, q:"For a 2 × 2 matrix A, if |A| = 5, then |adj A| is:",
    o:["5","25","10","1/5"], a:0,
    e:"|adj A| = |A|^(n−1) = |A|¹ = 5 for n = 2." },

  /* ---------------- MORE: PYQ-style (JEE Main / Advanced, memory-based) ---------------- */
  { s:"Physics", c:"Units & Dimensions", lvl:1, pyq:true, yr:"2023", q:"The dimensional formula of Planck's constant is:",
    o:["[ML²T⁻¹]","[ML²T⁻²]","[MLT⁻¹]","[ML⁻¹T⁻²]"], a:0,
    e:"E = hν gives h = E/ν = (kg m² s-2)/(s-1) = kg m² s-1, i.e. [ML²T⁻¹] (same as angular momentum)." },

  { s:"Physics", c:"Units & Dimensions", lvl:2, pyq:true, yr:"2022", q:"The dimensional formula of Young's modulus is:",
    o:["[ML⁻¹T⁻²]","[MLT⁻²]","[ML²T⁻²]","[ML⁻²T⁻¹]"], a:0,
    e:"Young's modulus = stress/strain = (F/A)/dimensionless = N/m² = kg m-1 s-2 = [ML⁻¹T⁻²]." },

  { s:"Physics", c:"Kinematics", lvl:2, pyq:true, yr:"2023", q:"A projectile is thrown with a speed for which the maximum horizontal range is 100 m. Its range when thrown at 30° to the horizontal with the same speed is:",
    o:["86.6 m","50 m","100 m","75 m"], a:0,
    e:"R = u² sin²θ/g. Rmax = u²/g = 100 m (at 45°). At 30°: R = 100 × sin 60° = 86.6 m." },

  { s:"Physics", c:"Laws of Motion", lvl:2, pyq:true, yr:"2021", q:"A body of mass 2 kg moving at 4 m/s collides head-on and elastically with an identical stationary body. The speed of the second body after the collision is:",
    o:["4 m/s","2 m/s","0","8 m/s"], a:0,
    e:"In a one-dimensional elastic collision between equal masses, velocities are exchanged: the first stops and the second moves off at 4 m/s." },

  { s:"Physics", c:"Rotational Motion", lvl:2, q:"A solid sphere, a solid cylinder and a hollow sphere of the same mass and radius roll down an incline without slipping. Which reaches the bottom first?",
    o:["Solid sphere","Solid cylinder","Hollow sphere","All reach together"], a:0,
    e:"a = g sinθ/(1 + I/mR²). The solid sphere has the smallest I/mR² = 2/5, so it has the largest acceleration and arrives first (then cylinder 1/2, then hollow sphere 2/3)." },

  { s:"Physics", c:"Gravitation", lvl:2, pyq:true, yr:"2022", q:"A planet has the same density as Earth but twice its radius. Its escape velocity compared with Earth's is:",
    o:["2 times","Same","4 times","1/2 times"], a:0,
    e:"vₑ = √(2GM/R) and M = (4/3)πR3ρ, so vₑ ∝ R√ρ. Doubling R at the same density doubles vₑ: about 22.4 km/s." },

  { s:"Physics", c:"Gravitation", lvl:3, q:"The ratio of escape velocity to orbital velocity of a satellite close to Earth's surface is:",
    o:["√2","2","1/√2","1"], a:0,
    e:"vₑ = √(2gR) and v_o = √(gR), so the ratio is √2." },

  { s:"Physics", c:"Thermodynamics", lvl:1, q:"The ratio of specific heats Cp/Cv for a monatomic ideal gas is:",
    o:["5/3","7/5","4/3","3/2"], a:0,
    e:"For a monatomic gas, f = 3, so γ = 1 + 2/f = 5/3." },

  { s:"Physics", c:"Thermodynamics", lvl:2, q:"Two spheres of radii r and 2r are at the same temperature. The ratio of heat radiated per second by the first to the second is:",
    o:["1 : 4","1 : 2","4 : 1","1 : 8"], a:0,
    e:"By Stefan's law, power ∝ surface area ∝ r². So the ratio is r² : (2r)² = 1 : 4." },

  { s:"Physics", c:"Waves & Sound", lvl:2, pyq:true, yr:"2023", q:"A simple pendulum is taken into a lift that is freely falling. Its time period becomes:",
    o:["Infinite (it stops oscillating)","Zero","Halved","Doubled"], a:0,
    e:"T = 2π√(L/g_eff). In free fall g_eff = 0, so T → ∞ and the pendulum no longer oscillates." },

  { s:"Physics", c:"Waves & Sound", lvl:2, q:"The fundamental frequency of a stretched string is 200 Hz. If its tension is made four times, the fundamental frequency becomes:",
    o:["400 Hz","800 Hz","200 Hz","100 Hz"], a:0,
    e:"f ∝ √T. Making T four times multiplies f by √4 = 2, giving 400 Hz." },

  { s:"Physics", c:"Electrostatics", lvl:2, pyq:true, yr:"2022", q:"A parallel plate capacitor has capacitance C. If the area of each plate is doubled and the separation between them is halved, the new capacitance is:",
    o:["4C","2C","C/2","C/4"], a:0,
    e:"C = ε0A/d. Doubling A doubles C and halving d doubles it again: C' = 4C." },

  { s:"Physics", c:"Current Electricity", lvl:2, pyq:true, yr:"2021", q:"A wire of resistance R is stretched uniformly to double its length. Its new resistance is:",
    o:["4R","2R","R/2","R"], a:0,
    e:"Stretching keeps the volume constant, so doubling the length halves the area: R' = ρ(2L)/(A/2) = 4R." },

  { s:"Physics", c:"Current Electricity", lvl:2, q:"A 4 Ω and a 6 Ω resistor are connected in parallel across a 12 V battery of negligible internal resistance. The total current drawn is:",
    o:["5 A","2 A","3 A","1.2 A"], a:0,
    e:"Parallel equivalent = 24/10 = 2.4 Ω. I = V/R = 12/2.4 = 5 A." },

  { s:"Physics", c:"Magnetism", lvl:2, q:"A charged particle moving perpendicular to a uniform magnetic field follows a circular path of radius r. If its speed is doubled, the radius becomes:",
    o:["2r","r","r/2","4r"], a:0,
    e:"r = mv/(qB), so r ∝ v: doubling the speed doubles the radius." },

  { s:"Physics", c:"EMI & AC", lvl:2, q:"The peak value of an alternating current is 10 A. Its rms value is:",
    o:["7.07 A","10 A","14.1 A","5 A"], a:0,
    e:"I_rms = I0/√2 = 10/1.414 ≈ 7.07 A." },

  { s:"Physics", c:"Optics", lvl:3, pyq:true, yr:"2023", q:"A convex lens of focal length f in air is immersed in water (n_water = 4/3, n_glass = 3/2). Its focal length in water becomes:",
    o:["4f","2f","f/4","f/2"], a:0,
    e:"1/f ∝ (n_glass/n_medium − 1). In air the factor is 0.5; in water it is (1.5/1.333 − 1) = 0.125, four times smaller — so f becomes 4f." },

  { s:"Physics", c:"Modern Physics", lvl:2, pyq:true, yr:"2022", q:"A metal has work function 2 eV. When light of energy 5 eV falls on it, the stopping potential is:",
    o:["3 V","5 V","2 V","7 V"], a:0,
    e:"eV0 = hν − φ = 5 − 2 = 3 eV, so V0 = 3 V." },

  { s:"Physics", c:"Modern Physics", lvl:3, q:"The momentum of a photon of wavelength 500 nm is about: (h = 6.63 × 10⁻³⁴ J s)",
    o:["1.33 × 10⁻²⁷ kg m/s","3.3 × 10⁻⁴⁰ kg m/s","1.33 × 10⁻²⁴ kg m/s","6.63 × 10⁻²⁷ kg m/s"], a:0,
    e:"p = h/λ = 6.63×10⁻³⁴ / 5×10⁻⁷ = 1.33 × 10⁻²⁷ kg m/s." },

  { s:"Physics", c:"Modern Physics", lvl:2, pyq:true, yr:"2021", q:"A radioactive sample has a half-life of 10 days. The fraction remaining after 40 days is:",
    o:["1/16","1/8","1/4","1/32"], a:0,
    e:"40 days = 4 half-lives, so the remaining fraction is (1/2)4 = 1/16." },

  { s:"Physics", c:"Properties of Matter", lvl:2, q:"The excess pressure inside a soap bubble of radius r and surface tension S is:",
    o:["4S/r","2S/r","S/r","S/2r"], a:0,
    e:"A soap bubble has two surfaces, so the excess pressure is 4S/r (a liquid drop has 2S/r)." },

  { s:"Physics", c:"Semiconductors", lvl:2, q:"In a full-wave rectifier fed by a 50 Hz AC supply, the ripple frequency of the output is:",
    o:["100 Hz","50 Hz","25 Hz","200 Hz"], a:0,
    e:"Both halves of every cycle are used, so the output pulses at twice the input frequency: 100 Hz." },

  /* ---------------- MORE: Chemistry PYQ-style ---------------- */
  { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:2, pyq:true, yr:"2022", q:"The mole fraction of the solute in a 1 molal aqueous solution is approximately:",
    o:["0.0177","0.100","0.982","0.500"], a:0,
    e:"1 kg water = 55.5 mol. Mole fraction of solute = 1/(1 + 55.5) = 0.0177." },

  { s:"Chemistry", c:"Solutions", lvl:2, pyq:true, yr:"2023", q:"The boiling point elevation of a 1 molal aqueous urea solution (Kb = 0.52 K kg/mol) is:",
    o:["0.52 K","1.04 K","0.26 K","5.2 K"], a:0,
    e:"ΔTb = i·Kb·m. Urea does not dissociate (i = 1), so ΔTb = 0.52 K." },

  { s:"Chemistry", c:"Equilibrium", lvl:3, pyq:true, yr:"2023", q:"The pH of a 10⁻⁸ M HCl solution at 25 °C is approximately:",
    o:["6.98","8.00","7.00","1.00"], a:0,
    e:"At this dilution the H+ from water cannot be ignored. Solving gives [H+] ≈ 1.05×10⁻⁷, so pH ≈ 6.98 (slightly acidic, as expected)." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:3, q:"The number of moles of KMnO₄ required to oxidise 1 mole of Fe²⁺ to Fe³⁺ in acidic medium is:",
    o:["1/5","1","5","2/5"], a:0,
    e:"MnO₄⁻ gains 5 electrons (Mn goes +7 → +2) per mole; each Fe²⁺ gives 1 electron. So 1/5 mole of KMnO₄ suffices." },

  { s:"Chemistry", c:"Redox & Electrochemistry", lvl:2, q:"The oxidation state of sulphur in H₂SO₅ (peroxymonosulphuric acid) is:",
    o:["+6","+8","+4","+2"], a:0,
    e:"H₂SO₅ contains one peroxide linkage (O in −1), giving 2(+1) + x + 3(−2) + 2(−1) = 0 → x = +6." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:2, pyq:true, yr:"2022", q:"The shape of the ClF₃ molecule is:",
    o:["T-shaped","Trigonal planar","Pyramidal","Linear"], a:0,
    e:"Cl has 3 bond pairs and 2 lone pairs (sp3d, trigonal bipyramidal electron geometry); lone pairs occupy equatorial positions, giving a T-shape." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:2, pyq:true, yr:"2023", q:"The hybridisation and number of lone pairs on Xe in XeF₄ are:",
    o:["sp3d2, 2 lone pairs","sp3d, 1 lone pair","sp3, 2 lone pairs","sp3d2, 0 lone pairs"], a:0,
    e:"Xe in XeF₄ has 4 bond pairs and 2 lone pairs → sp3d2 hybridisation, square planar shape." },

  { s:"Chemistry", c:"Chemical Bonding", lvl:2, q:"Which of the following has the highest boiling point?",
    o:["HF","HCl","HBr","HI"], a:0,
    e:"HF molecules form strong intermolecular hydrogen bonds, giving it an anomalously high boiling point." },

  { s:"Chemistry", c:"Atomic Structure", lvl:2, pyq:true, yr:"2021", q:"The number of unpaired electrons in the Fe³⁺ ion (Z = 26) is:",
    o:["5","4","3","1"], a:0,
    e:"Fe is [Ar]3d⁶ 4s²; Fe³⁺ is [Ar]3d5 — five singly occupied d orbitals, all unpaired." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:3, pyq:true, yr:"2022", q:"The complex [Co(NH₃)₆]³⁺ is diamagnetic. Its hybridisation and geometry are:",
    o:["d2sp3, octahedral (inner orbital)","sp3d2, octahedral (outer orbital)","dsp2, square planar","sp3, tetrahedral"], a:0,
    e:"Co³⁺ is d6; NH₃ is a strong field ligand, so electrons pair up leaving two empty 3d orbitals — d2sp3 hybridisation, low-spin octahedral, diamagnetic." },

  { s:"Chemistry", c:"d-Block & Coordination", lvl:2, q:"The general electronic configuration of lanthanides is:",
    o:["[Xe]4f¹⁻¹⁴ 5d⁰⁻¹ 6s²","[Xe]4f¹⁴ 5d¹⁰ 6s²","[Rn]5f¹⁻¹⁴ 6d¹⁻² 7s²","[Xe]3d¹⁻¹⁰ 4s²"], a:0,
    e:"Lanthanides fill the 4f subshell: [Xe] 4f1-14 5d0-1 6s2." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, pyq:true, yr:"2023", q:"The number of stereoisomers of 2,3-dibromobutane is:",
    o:["3","4","2","1"], a:0,
    e:"It has two chiral centres with identical substituents, so there are 3 stereoisomers: a pair of enantiomers (RR and SS) plus a meso compound." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"Which of the following reacts fastest by an SN1 mechanism?",
    o:["(CH₃)₃CCl","CH₃CH₂Cl","(CH₃)₂CHCl","CH₃Cl"], a:0,
    e:"SN1 proceeds via a carbocation; the tertiary tert-butyl cation is the most stable, so (CH₃)₃CCl ionises fastest." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"HCl adds to propene in the presence of peroxide/acid by Markovnikov's rule. The major product is:",
    o:["2-chloropropane","1-chloropropane","propane","1,2-dichloropropane"], a:0,
    e:"H+ adds to the terminal carbon to give the more stable secondary carbocation, so Cl- ends up on the middle carbon: 2-chloropropane." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"The carbylamine reaction (isocyanide test) is given only by:",
    o:["Primary amines","Secondary amines","Tertiary amines","Amides"], a:0,
    e:"Primary amines (R–NH₂) with CHCl₃ and alcoholic KOH form foul-smelling isocyanides — the carbylamine test." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"Which is the strongest acid among the following?",
    o:["FCH₂COOH","ClCH₂COOH","BrCH₂COOH","CH₃COOH"], a:0,
    e:"Fluorine is the most electronegative, giving the strongest −I effect and the most stable conjugate base: fluoroacetic acid is strongest." },

  { s:"Chemistry", c:"Organic Chemistry Basics", lvl:2, q:"Ozonolysis of ethene followed by hydrolysis gives:",
    o:["Formaldehyde (methanal)","Acetaldehyde","Acetone","Ethanoic acid"], a:0,
    e:"Ethene (CH2=CH2) breaks at the double bond to give two molecules of formaldehyde, HCHO." },

  { s:"Chemistry", c:"p-Block Elements", lvl:1, q:"Bleaching action of chlorine in the presence of moisture is due to:",
    o:["Nascent oxygen from HOCl","Chloride ions","HCl gas","Chlorine acting as a reducing agent"], a:0,
    e:"Cl₂ + H₂O → HOCl + HCl; HOCl decomposes to give nascent oxygen, which oxidises and bleaches the coloured matter." },

  { s:"Chemistry", c:"p-Block Elements", lvl:2, pyq:true, yr:"2021", q:"Which of the following is a Lewis acid?",
    o:["BF3","NH₃","H₂O","F-"], a:0,
    e:"BF3 is electron-deficient (empty 2p orbital on boron) and accepts an electron pair, so it is a Lewis acid." },

  { s:"Chemistry", c:"Nuclear & Miscellaneous", lvl:1, q:"Which radioisotope is commonly used for radiation therapy of cancer?",
    o:["Co-60","I-131","U-238","C-14"], a:0,
    e:"Cobalt-60 emits high-energy gamma rays used in cancer radiotherapy. (I-131 is mainly used for thyroid diagnosis/treatment.)" },

  /* ---------------- MORE: Maths PYQ-style ---------------- */
  { s:"Maths", c:"Quadratic Equations", lvl:1, pyq:true, yr:"2021", q:"If α and β are the roots of x² − 5x + 6 = 0, then α2 + β2 is:",
    o:["13","25","12","1"], a:0,
    e:"α + β = 5, αβ = 6. α2 + β2 = ((α+β)² − 2αβ = 25 − 12 = 13." },

  { s:"Maths", c:"Quadratic Equations", lvl:1, q:"If the roots of x² + px + q = 0 are 2 and 3, then (p, q) is:",
    o:["(−5, 6)","(5, 6)","(−6, 5)","(5, −6)"], a:0,
    e:"Sum = 5 = −p → p = −5; product = 6 = q." },

  { s:"Maths", c:"Limits & Continuity", lvl:2, pyq:true, yr:"2023", q:"The value of lim(x→0) (1 − cos x)/x² is:",
    o:["1/2","1","2","0"], a:0,
    e:"1 − cos x = 2 sin²(x/2), so the limit is 2·(x/2)2/x² = 2 × 1/4 = 1/2." },

  { s:"Maths", c:"Differentiation", lvl:1, q:"The derivative of sin⁻¹x with respect to x is:",
    o:["1/√(1 − x²)","−1/√(1 − x²)","1/(1 + x²)","−1/(1 + x²)"], a:0,
    e:"Standard result: d/dx (sin⁻¹x) = 1/√(1 − x²)." },

  { s:"Maths", c:"Differentiation", lvl:2, q:"If y = eˣ sin x, then dy/dx equals:",
    o:["eˣ(sin x + cos x)","eˣ cos x","eˣ(sin x − cos x)","eˣ sin x"], a:0,
    e:"Product rule: eˣ sin x + eˣ cos x = eˣ(sin x + cos x)." },

  { s:"Maths", c:"Differentiation", lvl:2, pyq:true, yr:"2022", q:"If f(x) = x³ − 3x² + 3x − 1, then f'(2) is:",
    o:["3","0","6","12"], a:0,
    e:"f(x) = (x − 1)3, so f'(x) = 3(x − 1)²; f'(2) = 3(1)2 = 3." },

  { s:"Maths", c:"Application of Derivatives", lvl:2, q:"The minimum value of x + 1/x for x > 0 is:",
    o:["2","1","0","4"], a:0,
    e:"AM-GM: x + 1/x ≥ 2√(x · 1/x) = 2, with equality at x = 1." },

  { s:"Maths", c:"Integration", lvl:2, pyq:true, yr:"2023", q:"The value of ∫₀^(π/2) sin²x dx is:",
    o:["π/4","π/2","π","1"], a:0,
    e:"sin²x = (1 − cos 2x)/2. Integrate: [x/2 − sin²x/4] from 0 to π/2 = π/4." },

  { s:"Maths", c:"Integration", lvl:2, q:"The value of ∫ dx/(x² + a²) is:",
    o:["(1/a) tan⁻¹(x/a) + C","tan⁻¹(x/a) + C","(1/a) sin⁻¹(x/a) + C","ln(x² + a²) + C"], a:0,
    e:"Standard integral: ∫ dx/(x² + a²) = (1/a) tan⁻¹(x/a) + C." },

  { s:"Maths", c:"Integration", lvl:3, q:"The area bounded by the curve y = x², the x-axis and the lines x = 0 and x = 2 is:",
    o:["8/3 sq units","4 sq units","8 sq units","4/3 sq units"], a:0,
    e:"Area = ∫₀² x² dx = [x³/3] from 0 to 2 = 8/3." },

  { s:"Maths", c:"Differential Equations", lvl:2, pyq:true, yr:"2022", q:"The integrating factor of the differential equation dy/dx − y/x = x² is:",
    o:["1/x","x","x²","e⁻ˣ"], a:0,
    e:"P = −1/x, so IF = e^(∫−1/x dx) = e^(−ln x) = 1/x." },

  { s:"Maths", c:"Vectors", lvl:2, pyq:true, yr:"2021", q:"If |a| = 1, |b| = 2 and a·b = 1, then |a − b| is:",
    o:["√3","3","√5","1"], a:0,
    e:"|a − b|² = |a|² + |b|² − 2a·b = 1 + 4 − 2 = 3, so |a − b| = √3." },

  { s:"Maths", c:"3D Geometry", lvl:2, pyq:true, yr:"2023", q:"The angle between the lines with direction ratios (1, 1, 2) and (2, −1, 1) is:",
    o:["60°","30°","90°","45°"], a:0,
    e:"cos θ = (1·2 + 1·(−1) + 2·1)/(√6 · √6) = 3/6 = 1/2, so θ = 60°." },

  { s:"Maths", c:"3D Geometry", lvl:2, q:"The distance between the parallel planes 2x + 3y + 4z = 4 and 2x + 3y + 4z = 8 is:",
    o:["4/√29","4","8/√29","2/√29"], a:0,
    e:"Distance = |8 − 4|/√(4 + 9 + 16) = 4/√29." },

  { s:"Maths", c:"Permutations & Combinations", lvl:1, q:"How many 4-digit numbers can be formed using the digits 1, 2, 3, 4 without repetition?",
    o:["24","12","16","256"], a:0,
    e:"All 4 digits used, arranged in 4! = 24 ways." },

  { s:"Maths", c:"Permutations & Combinations", lvl:2, q:"The number of ways of arranging the letters of the word INDIA is:",
    o:["60","120","20","30"], a:0,
    e:"5 letters with I repeated twice: 5!/2! = 60." },

  { s:"Maths", c:"Binomial Theorem", lvl:2, pyq:true, yr:"2022", q:"The coefficient of x5 in the expansion of (1 + x)8 is:",
    o:["56","28","70","8"], a:0,
    e:"Coefficient = C(8,5) = C(8,3) = 56." },

  { s:"Maths", c:"Probability", lvl:2, pyq:true, yr:"2023", q:"The probability that a leap year chosen at random has 53 Sundays is:",
    o:["2/7","1/7","3/7","1/2"], a:0,
    e:"A leap year has 366 days = 52 weeks + 2 extra days. The two extra days include a Sunday in 2 of the 7 equally likely pairs (Sat-Sun, Sun-Mon): 2/7." },

  { s:"Maths", c:"Probability", lvl:2, q:"For a binomial distribution with n = 10 and p = 0.3, the mean is:",
    o:["3","7","2.1","0.3"], a:0,
    e:"Mean = np = 10 × 0.3 = 3." },

  { s:"Maths", c:"Statistics", lvl:2, pyq:true, yr:"2021", q:"For a binomial distribution with n = 10 and p = 0.3, the variance is:",
    o:["2.1","3","4.9","0.7"], a:0,
    e:"Variance = npq = 10 × 0.3 × 0.7 = 2.1." },

  { s:"Maths", c:"Complex Numbers", lvl:1, q:"If z = 1 + i, then z2 equals:",
    o:["2i","2","1 − i","−2i"], a:0,
    e:"(1 + i)2 = 1 + 2i + i2 = 1 + 2i − 1 = 2i." },

  { s:"Maths", c:"Sequences & Series", lvl:1, q:"The 5th term of the GP 2, 6, 18, ... is:",
    o:["162","54","486","108"], a:0,
    e:"a = 2, r = 3, so a₅ = ar⁴ = 2 × 81 = 162." },

  { s:"Maths", c:"Conic Sections", lvl:2, q:"The equation of the circle with centre (2, −3) and radius 5 is:",
    o:["(x − 2)² + (y + 3)² = 25","(x + 2)2 + (y − 3)2 = 25","(x − 2)² + (y − 3)2 = 5","x² + y² = 25"], a:0,
    e:"Standard form (x − h)² + (y − k)² = r² with (h, k) = (2, −3), r = 5." },

  { s:"Maths", c:"Matrices & Determinants", lvl:2, pyq:true, yr:"2022", q:"A is a 3 × 3 matrix with |A| = 5. Then |adj A| is:",
    o:["25","5","125","1/5"], a:0,
    e:"|adj A| = |A|^(n−1) = |A|² = 25 for a 3 × 3 matrix." }
];

/* ---------- helpers ---------- */
const SUBJECTS = ["Physics", "Chemistry", "Maths"];

const SUBJECT_META = {
  Physics:   { color: "#60a5fa", icon: "⚛", short: "PHY" },
  Chemistry: { color: "#34d399", icon: "⌬", short: "CHE" },
  Maths:     { color: "#fbbf24", icon: "∑", short: "MAT" }
};

const LEVEL_LABELS = { 1: "Warm-up", 2: "JEE Main", 3: "JEE Advanced" };
const LEVEL_TIME_SEC = { 1: 45, 2: 90, 3: 150 };


/* ============================================================
   PARAMETRIC JEE PYQ-PATTERN ENGINE (20,000 Deterministic Questions)
   Runs in <60ms on boot in both Node.js and the browser so both
   players in a 1v1 battle share identical question IDs & pools.
   Difficulty tiers:
     lvl 1 = Warm-up (NCERT / 1-step, ~25%)
     lvl 2 = JEE Main (NTA 2-step PYQ patterns, ~55%)
     lvl 3 = JEE Advanced (Multi-concept / tough, ~20%)
   ============================================================ */
(function buildParametricJEEBank() {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rng = mulberry32(20270518);
  const rInt = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const fmt = (n, dec) => {
    const d = dec === undefined ? 2 : dec;
    const v = Number(n.toFixed(d));
    return Object.is(v, -0) ? "0" : String(v);
  };

  function makeOpts(correctVal, distractors, unit, dec) {
    const u = unit ? " " + unit : "";
    const cStr = fmt(correctVal, dec) + u;
    const set = new Set([cStr]);
    const list = [cStr];
    for (let i = 0; i < distractors.length && list.length < 4; i++) {
      const val = distractors[i];
      if (!Number.isFinite(val)) continue;
      const s = fmt(val, dec) + u;
      if (!set.has(s)) { set.add(s); list.push(s); }
    }
    let bump = 1;
    while (list.length < 4) {
      const step = Math.abs(correctVal) >= 10 ? bump * 2 : bump * 0.5;
      const cand = fmt(correctVal + (bump % 2 ? step : -step), dec) + u;
      if (!set.has(cand)) { set.add(cand); list.push(cand); }
      bump++;
    }
    // Deterministic shuffle of options so correct index varies
    const idx = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp;
    }
    const o = idx.map((k) => list[k]);
    return { o, a: idx.indexOf(0) };
  }

  // ---- PHYSICS TEMPLATES ----
  const PHY_TEMPLATES = [
    // Level 1 (Warm-up)
    () => {
      const u = rInt(2, 40), a = rInt(1, 12), t = rInt(2, 15);
      const v = u + a * t;
      const { o, a: ans } = makeOpts(v, [u + a + t, u * t + a, Math.abs(u - a * t), v + a], "m/s", 0);
      return { s:"Physics", c:"Kinematics", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`A particle starts with initial velocity ${u} m/s and moves with uniform acceleration ${a} m/s². Its velocity after ${t} s is:`,
        o, a:ans, e:`Using v = u + at = ${u} + (${a})(${t}) = ${v} m/s.` };
    },
    () => {
      const m = rInt(2, 50), v = rInt(2, 30);
      const ke = 0.5 * m * v * v;
      const { o, a: ans } = makeOpts(ke, [m * v * v, m * v, 0.25 * m * v * v, ke + m * v], "J", 1);
      return { s:"Physics", c:"Work, Energy & Power", lvl:1, pyq:false,
        q:`A body of mass ${m} kg moves with a speed of ${v} m/s. Its kinetic energy is:`,
        o, a:ans, e:`KE = ½mv² = ½ × ${m} × ${v}² = ${fmt(ke, 1)} J.` };
    },
    () => {
      const r1 = rInt(2, 30), r2 = rInt(2, 30);
      const req = (r1 * r2) / (r1 + r2);
      const { o, a: ans } = makeOpts(req, [r1 + r2, (r1 + r2) / 2, Math.abs(r1 - r2) || r1, req * 2], "Ω", 2);
      return { s:"Physics", c:"Current Electricity", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`Two resistors of ${r1} Ω and ${r2} Ω are connected in parallel. Their equivalent resistance is:`,
        o, a:ans, e:`R_eq = (R₁R₂)/(R₁ + R₂) = (${r1}×${r2})/(${r1}+${r2}) = ${fmt(req, 2)} Ω.` };
    },
    () => {
      const f = rInt(50, 600), lam = rInt(2, 25) * 0.1;
      const v = f * lam;
      const { o, a: ans } = makeOpts(v, [f / lam, v / 2, v * 2, f + lam], "m/s", 1);
      return { s:"Physics", c:"Waves & Sound", lvl:1, pyq:false,
        q:`A wave has frequency ${f} Hz and wavelength ${fmt(lam, 1)} m. Its speed of propagation is:`,
        o, a:ans, e:`v = fλ = ${f} × ${fmt(lam, 1)} = ${fmt(v, 1)} m/s.` };
    },
    // Level 2 (JEE Main)
    () => {
      const v1 = rInt(2, 12) * 10, v2 = rInt(2, 12) * 10;
      if (v1 === v2) return null;
      const avg = (2 * v1 * v2) / (v1 + v2);
      const { o, a: ans } = makeOpts(avg, [(v1 + v2) / 2, Math.sqrt(v1 * v2), avg * 0.5, (v1 * v2) / (v1 + v2)], "km/h", 2);
      return { s:"Physics", c:"Kinematics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A car travels the first half of a straight distance at ${v1} km/h and the second half at ${v2} km/h. Its average speed for the entire trip is:`,
        o, a:ans, e:`For equal distances, v_avg = 2v₁v₂/(v₁ + v₂) = 2(${v1})(${v2})/(${v1}+${v2}) = ${fmt(avg, 2)} km/h.` };
    },
    () => {
      const u = rInt(10, 60), ang = pick([30, 45, 60]);
      const rad = (ang * Math.PI) / 180;
      const R = (u * u * Math.sin(2 * rad)) / 10;
      const { o, a: ans } = makeOpts(R, [(u * u * Math.sin(rad)) / 10, (u * u) / 10, R / 2, R * 2], "m", 1);
      return { s:"Physics", c:"Kinematics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A projectile is launched at ${u} m/s at an angle of ${ang}° to the horizontal (g = 10 m/s²). Its horizontal range is:`,
        o, a:ans, e:`R = u² sin(2θ)/g = (${u}² × sin ${2 * ang}°)/10 = ${fmt(R, 1)} m.` };
    },
    () => {
      const m = rInt(2, 25), a = rInt(1, 8), dir = pick(["upward", "downward"]);
      const T = dir === "upward" ? m * (10 + a) : m * (10 - a);
      const { o, a: ans } = makeOpts(T, [m * 10, dir === "upward" ? m * (10 - a) : m * (10 + a), m * a, T + 10 * m], "N", 0);
      return { s:"Physics", c:"Laws of Motion", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A block of mass ${m} kg hangs by a light string inside a lift accelerating ${dir} at ${a} m/s² (g = 10 m/s²). The tension in the string is:`,
        o, a:ans, e:`T = m(g ${dir === "upward" ? "+" : "−"} a) = ${m}(10 ${dir === "upward" ? "+" : "−"} ${a}) = ${T} N.` };
    },
    () => {
      const a = rInt(1, 6), b = rInt(1, 10), c = rInt(1, 9), t = rInt(1, 5);
      const acc = 6 * a * t - 2 * b;
      const { o, a: ans } = makeOpts(acc, [3 * a * t * t - 2 * b * t + c, 6 * a * t + 2 * b, 6 * a * t, acc + b], "m/s²", 0);
      return { s:"Physics", c:"Kinematics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The position of a particle along the x-axis is given by x(t) = ${a}t³ − ${b}t² + ${c}t (SI units). Its acceleration at t = ${t} s is:`,
        o, a:ans, e:`v = dx/dt = ${3 * a}t² − ${2 * b}t + ${c}; a = dv/dt = ${6 * a}t − ${2 * b}. At t = ${t} s, a = ${acc} m/s².` };
    },
    () => {
      const I = rInt(1, 12), R = rInt(2, 25), t = rInt(5, 60);
      const H = I * I * R * t;
      const { o, a: ans } = makeOpts(H, [I * R * t, I * I * R, H / 2, H * 2], "J", 0);
      return { s:"Physics", c:"Current Electricity", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A resistor of ${R} Ω carries a steady current of ${I} A for ${t} s. The thermal energy dissipated is:`,
        o, a:ans, e:`By Joule's law, H = I²Rt = ${I}² × ${R} × ${t} = ${H} J.` };
    },
    () => {
      const E = rInt(6, 36), r = rInt(1, 4), R = rInt(2, 20);
      const V = (E * R) / (R + r);
      const { o, a: ans } = makeOpts(V, [E, (E * r) / (R + r), E / (R + r), V * 0.5], "V", 2);
      return { s:"Physics", c:"Current Electricity", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A cell of emf ${E} V and internal resistance ${r} Ω is connected across an external resistor of ${R} Ω. The terminal potential difference is:`,
        o, a:ans, e:`I = E/(R + r) = ${E}/${R + r} A. Terminal voltage V = IR = ${fmt(V, 2)} V.` };
    },
    () => {
      const phi1 = rInt(10, 60), phi2 = rInt(1, phi1 - 2), dt = rInt(2, 20) * 0.1;
      const N = rInt(1, 20) * 5;
      const emf = (N * (phi1 - phi2)) / dt;
      const { o, a: ans } = makeOpts(emf, [(phi1 - phi2) / dt, emf / 2, emf * 2, (N * (phi1 + phi2)) / dt], "V", 1);
      return { s:"Physics", c:"EMI & AC", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The magnetic flux through each turn of a ${N}-turn coil drops from ${phi1} Wb to ${phi2} Wb in ${fmt(dt, 1)} s. The magnitude of induced emf is:`,
        o, a:ans, e:`|ε| = N|ΔΦ/Δt| = ${N} × (${phi1} − ${phi2})/${fmt(dt, 1)} = ${fmt(emf, 1)} V.` };
    },
    () => {
      const hv = rInt(4, 15) * 0.5, phi = rInt(2, Math.floor(hv * 2) - 1) * 0.5;
      const kmax = hv - phi;
      const { o, a: ans } = makeOpts(kmax, [hv + phi, hv, phi, kmax * 2], "eV", 2);
      return { s:"Physics", c:"Modern Physics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`Photons of energy ${fmt(hv, 1)} eV fall on a photosensitive surface of work function ${fmt(phi, 1)} eV. The maximum kinetic energy of emitted photoelectrons is:`,
        o, a:ans, e:`By Einstein's photoelectric equation, K_max = hν − φ = ${fmt(hv, 1)} − ${fmt(phi, 1)} = ${fmt(kmax, 2)} eV.` };
    },
    () => {
      const T1 = rInt(4, 12) * 100, T2 = rInt(2, Math.floor(T1 / 100) - 1) * 100;
      const eta = (1 - T2 / T1) * 100;
      const { o, a: ans } = makeOpts(eta, [(T2 / T1) * 100, 100 - eta / 2, eta / 2, Math.min(99, eta + 15)], "%", 1);
      return { s:"Physics", c:"Thermodynamics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A Carnot engine operates between a hot reservoir at ${T1} K and a cold sink at ${T2} K. Its efficiency is:`,
        o, a:ans, e:`η = (1 − T₂/T₁) × 100% = (1 − ${T2}/${T1}) × 100% = ${fmt(eta, 1)}%.` };
    },
    // Level 3 (JEE Advanced)
    () => {
      const m1 = rInt(1, 10), v1 = rInt(4, 24), m2 = rInt(2, 12);
      const loss = (0.5 * m1 * m2 * v1 * v1) / (m1 + m2);
      const { o, a: ans } = makeOpts(loss, [0.5 * m1 * v1 * v1, (0.5 * m1 * m1 * v1 * v1) / (m1 + m2), loss / 2, loss * 2], "J", 1);
      return { s:"Physics", c:"Work, Energy & Power", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`A ${m1} kg block moving at ${v1} m/s collides head-on and sticks to a stationary ${m2} kg block on a smooth track. The kinetic energy lost in this perfectly inelastic collision is:`,
        o, a:ans, e:`ΔKE = ½ [m₁m₂/(m₁+m₂)] v₁² = ½ × (${m1}×${m2}/${m1 + m2}) × ${v1}² = ${fmt(loss, 1)} J.` };
    },
    () => {
      const R = rInt(1, 9) * 10, XL = rInt(1, 12) * 10, XC = rInt(1, 10) * 10;
      if (XL === XC) return null;
      const Z = Math.hypot(R, XL - XC);
      const pf = R / Z;
      const { o, a: ans } = makeOpts(pf, [Math.abs(XL - XC) / Z, R / (R + Math.abs(XL - XC)), pf * 0.5, Math.min(1, pf + 0.15)], "", 3);
      return { s:"Physics", c:"EMI & AC", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`A series LCR circuit has R = ${R} Ω, X_L = ${XL} Ω, and X_C = ${XC} Ω. The power factor cos φ of the circuit is:`,
        o, a:ans, e:`Z = √(R² + (X_L − X_C)²) = ${fmt(Z, 2)} Ω. Power factor = R/Z = ${R}/${fmt(Z, 2)} = ${fmt(pf, 3)}.` };
    },
    () => {
      const shape = pick([
        { name: "solid sphere", k: 2 / 5, frac: "2/5" },
        { name: "hollow sphere", k: 2 / 3, frac: "2/3" },
        { name: "solid cylinder", k: 1 / 2, frac: "1/2" },
        { name: "thin ring", k: 1, frac: "1" }
      ]);
      const ang = pick([30, 37, 45, 53, 60]);
      const sinMap = { 30: 0.5, 37: 0.6, 45: 0.707, 53: 0.8, 60: 0.866 };
      const acc = (10 * sinMap[ang]) / (1 + shape.k);
      const { o, a: ans } = makeOpts(acc, [10 * sinMap[ang], (10 * sinMap[ang]) * shape.k, acc * 0.5, (10 * sinMap[ang]) / (2 + shape.k)], "m/s²", 2);
      return { s:"Physics", c:"Rotational Motion", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`A ${shape.name} rolls without slipping down an inclined plane of angle ${ang}° (g = 10 m/s²). Its linear acceleration down the incline is:`,
        o, a:ans, e:`a = g sin θ / (1 + I/mR²) = (10 × ${sinMap[ang]}) / (1 + ${shape.frac}) = ${fmt(acc, 2)} m/s².` };
    },
    () => {
      const V = rInt(1, 25) * 4;
      const lam = 12.27 / Math.sqrt(V);
      const { o, a: ans } = makeOpts(lam, [12.27 / V, lam * 2, lam / 2, 12.27 * Math.sqrt(V) / 10], "Å", 2);
      return { s:"Physics", c:"Modern Physics", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`An electron is accelerated from rest through a potential difference of ${V} V. Its de Broglie wavelength is closest to:`,
        o, a:ans, e:`λ ≈ 12.27/√V Å = 12.27/√${V} ≈ ${fmt(lam, 2)} Å.` };
    }
  ];

  // ---- CHEMISTRY TEMPLATES ----
  const CHE_TEMPLATES = [
    // Level 1 (Warm-up)
    () => {
      const sub = pick([
        { name: "H₂O", M: 18 }, { name: "CO₂", M: 44 }, { name: "NH₃", M: 17 },
        { name: "CH₄", M: 16 }, { name: "NaOH", M: 40 }, { name: "CaCO₃", M: 100 }, { name: "H₂SO₄", M: 98 }
      ]);
      const moles = rInt(1, 15) * 0.5;
      const mass = moles * sub.M;
      const { o, a: ans } = makeOpts(moles, [moles * 2, moles * 0.5, mass / 10, moles + 1], "mol", 2);
      return { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`How many moles are present in ${fmt(mass, 1)} g of ${sub.name} (molar mass = ${sub.M} g/mol)?`,
        o, a:ans, e:`Moles = mass / molar mass = ${fmt(mass, 1)} / ${sub.M} = ${fmt(moles, 2)} mol.` };
    },
    () => {
      const n = rInt(1, 6);
      const maxE = 2 * n * n;
      const { o, a: ans } = makeOpts(maxE, [n * n, 2 * n, 4 * n * n, maxE + 2], "", 0);
      return { s:"Chemistry", c:"Atomic Structure", lvl:1, pyq:false,
        q:`The maximum number of electrons that can be accommodated in the shell with principal quantum number n = ${n} is:`,
        o, a:ans, e:`Maximum electrons in shell n = 2n² = 2(${n}²) = ${maxE}.` };
    },
    () => {
      const exp = rInt(1, 6);
      const { o, a: ans } = makeOpts(exp, [14 - exp, exp + 1, exp - 1 || 7, exp * 2], "", 1);
      return { s:"Chemistry", c:"Equilibrium", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`The pH of a 10⁻${exp} M aqueous HCl solution at 25 °C is:`,
        o, a:ans, e:`HCl is a strong acid: [H⁺] = 10⁻${exp} M, so pH = −log(10⁻${exp}) = ${exp}.` };
    },
    // Level 2 (JEE Main)
    () => {
      const M_sub = pick([{ name: "NaOH", M: 40 }, { name: "H₂SO₄", M: 98 }, { name: "urea (M=60)", M: 60 }, { name: "glucose (M=180)", M: 180 }]);
      const mol = rInt(1, 10) * 0.1;
      const mass = mol * M_sub.M;
      const volMl = pick([200, 250, 500, 1000, 2000]);
      const M = mol / (volMl / 1000);
      const { o, a: ans } = makeOpts(M, [M * 2, M / 2, M * 10, mol], "M", 2);
      return { s:"Chemistry", c:"Mole Concept & Stoichiometry", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`${fmt(mass, 1)} g of ${M_sub.name} is dissolved to make ${volMl} mL of aqueous solution. The molarity of the solution is:`,
        o, a:ans, e:`Moles = ${fmt(mass, 1)}/${M_sub.M} = ${fmt(mol, 2)}. Molarity = ${fmt(mol, 2)} / (${volMl}/1000 L) = ${fmt(M, 2)} M.` };
    },
    () => {
      const n = rInt(2, 6), l = rInt(0, Math.min(3, n - 1));
      const subName = ["s", "p", "d", "f"][l];
      const nodes = n - l - 1;
      const { o, a: ans } = makeOpts(nodes, [n - 1, n - l, l, nodes + 2], "", 0);
      return { s:"Chemistry", c:"Atomic Structure", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The number of radial (spherical) nodes in a ${n}${subName} orbital is:`,
        o, a:ans, e:`Radial nodes = n − l − 1 = ${n} − ${l} − 1 = ${nodes}.` };
    },
    () => {
      const n = rInt(1, 5), Z = rInt(1, 4);
      const sp = ["H", "He⁺", "Li²⁺", "Be³⁺"][Z - 1];
      const E = -13.6 * (Z * Z) / (n * n);
      const { o, a: ans } = makeOpts(E, [-13.6 * Z / (n * n), -13.6 / (n * n), -E, E * 2], "eV", 2);
      return { s:"Chemistry", c:"Atomic Structure", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`According to Bohr's model, the energy of an electron in the n = ${n} orbit of ${sp} (Z = ${Z}) is:`,
        o, a:ans, e:`E_n = −13.6 × Z²/n² = −13.6 × ${Z}²/${n}² = ${fmt(E, 2)} eV.` };
    },
    () => {
      const k = rInt(1, 20) * 0.01;
      const tHalf = 0.693 / k;
      const { o, a: ans } = makeOpts(tHalf, [1 / k, 0.693 * k, tHalf * 2, tHalf / 2], "min", 2);
      return { s:"Chemistry", c:"Chemical Kinetics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`A first-order reaction has a rate constant k = ${fmt(k, 2)} min⁻¹. Its half-life t₁/₂ is:`,
        o, a:ans, e:`For a first-order reaction, t₁/₂ = 0.693 / k = 0.693 / ${fmt(k, 2)} = ${fmt(tHalf, 2)} min.` };
    },
    () => {
      const m = rInt(1, 12) * 0.25, iFactor = pick([1, 2, 3]);
      const solute = iFactor === 1 ? "urea (i = 1)" : iFactor === 2 ? "NaCl (i = 2)" : "CaCl₂ (i = 3)";
      const dTb = iFactor * 0.52 * m;
      const { o, a: ans } = makeOpts(dTb, [0.52 * m, dTb * 2, dTb / 2, iFactor * 1.86 * m], "K", 2);
      return { s:"Chemistry", c:"Solutions", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The boiling point elevation of a ${fmt(m, 2)} molal aqueous solution of ${solute} (K_b = 0.52 K kg/mol) is:`,
        o, a:ans, e:`ΔT_b = i · K_b · m = ${iFactor} × 0.52 × ${fmt(m, 2)} = ${fmt(dTb, 2)} K.` };
    },
    () => {
      const dH = rInt(20, 120), dS = rInt(50, 250);
      const T = (dH * 1000) / dS;
      const { o, a: ans } = makeOpts(T, [dH / dS, T * 2, T / 2, T + 100], "K", 1);
      return { s:"Chemistry", c:"Thermodynamics", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`For a reaction, ΔH = +${dH} kJ/mol and ΔS = +${dS} J/(mol·K). Above what temperature does the reaction become spontaneous?`,
        o, a:ans, e:`Spontaneity starts at ΔG = 0 ⇒ T = ΔH/ΔS = ${dH * 1000}/${dS} = ${fmt(T, 1)} K.` };
    },
    // Level 3 (JEE Advanced)
    () => {
      const tHalf = rInt(5, 40), nHalves = rInt(2, 5);
      const totalT = tHalf * nHalves;
      const pctDone = (1 - Math.pow(0.5, nHalves)) * 100;
      const { o, a: ans } = makeOpts(pctDone, [Math.pow(0.5, nHalves) * 100, Math.min(99, 50 * nHalves / 2), pctDone - 12.5, 100 - pctDone / 2], "%", 2);
      return { s:"Chemistry", c:"Chemical Kinetics", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`A first-order reaction has a half-life of ${tHalf} minutes. What percentage of the reactant is consumed after ${totalT} minutes?`,
        o, a:ans, e:`${totalT} min = ${nHalves} half-lives. Remaining = (1/2)^${nHalves}; consumed = (1 − 1/${Math.pow(2, nHalves)}) × 100% = ${fmt(pctDone, 2)}%.` };
    },
    () => {
      const C = pick([0.01, 0.04, 0.09, 0.1, 0.16, 0.25]), kaBase = pick([1, 2, 4, 5]), kaExp = pick([4, 5, 6]);
      const Ka = kaBase * Math.pow(10, -kaExp);
      const H = Math.sqrt(Ka * C);
      const pH = -Math.log10(H);
      const { o, a: ans } = makeOpts(pH, [pH + 1, pH - 1, -Math.log10(C), kaExp], "", 2);
      return { s:"Chemistry", c:"Equilibrium", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`Calculate the approximate pH of a ${C} M monoprotic weak acid solution with K_a = ${kaBase} × 10⁻${kaExp}:`,
        o, a:ans, e:`[H⁺] = √(K_a·C) = √(${kaBase}×10⁻${kaExp} × ${C}) = ${H.toExponential(2)} M ⇒ pH = −log[H⁺] ≈ ${fmt(pH, 2)}.` };
    },
    () => {
      const eCat = rInt(30, 150) * 0.01, eAn = -rInt(20, 120) * 0.01;
      const eCell = eCat - eAn;
      const n = pick([1, 2]);
      const dG = -n * 96.5 * eCell; // in kJ/mol
      const { o, a: ans } = makeOpts(dG, [-dG, dG / 2, -n * 96.5 * (eCat + eAn), dG * 2], "kJ/mol", 1);
      return { s:"Chemistry", c:"Redox & Electrochemistry", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`A galvanic cell (n = ${n}) has E°_cathode = +${fmt(eCat, 2)} V and E°_anode = ${fmt(eAn, 2)} V. Using F = 96500 C/mol, ΔG° is:`,
        o, a:ans, e:`E°_cell = ${fmt(eCat, 2)} − (${fmt(eAn, 2)}) = ${fmt(eCell, 2)} V. ΔG° = −nFE°_cell = ${fmt(dG, 1)} kJ/mol.` };
    }
  ];

  // ---- MATHEMATICS TEMPLATES ----
  const MAT_TEMPLATES = [
    // Level 1 (Warm-up)
    () => {
      const n = rInt(5, 45);
      const sum = (n * (n + 1)) / 2;
      const { o, a: ans } = makeOpts(sum, [n * n, (n * (n - 1)) / 2, sum + n, sum * 2], "", 0);
      return { s:"Maths", c:"Sequences & Series", lvl:1, pyq:false,
        q:`The sum of the first ${n} natural numbers (1 + 2 + … + ${n}) is:`,
        o, a:ans, e:`S_n = n(n + 1)/2 = ${n} × ${n + 1} / 2 = ${sum}.` };
    },
    () => {
      const a = rInt(-12, 12) || 3, b = rInt(-12, 12) || 4;
      const mod = Math.hypot(a, b);
      const { o, a: ans } = makeOpts(mod, [Math.abs(a) + Math.abs(b), a * a + b * b, Math.abs(a - b) || 1, mod * 2], "", 2);
      return { s:"Maths", c:"Complex Numbers", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`The modulus |z| of the complex number z = ${a} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}i is:`,
        o, a:ans, e:`|z| = √((${a})² + (${b})²) = √${a * a + b * b} = ${fmt(mod, 2)}.` };
    },
    () => {
      const a = rInt(-9, 9), b = rInt(-9, 9), c = rInt(-9, 9), d = rInt(-9, 9);
      const det = a * d - b * c;
      const { o, a: ans } = makeOpts(det, [a * d + b * c, b * c - a * d, a * b - c * d, det + 2], "", 0);
      return { s:"Maths", c:"Matrices & Determinants", lvl:1, pyq:true, yr:"PYQ Pattern",
        q:`The determinant of the 2×2 matrix [[${a}, ${b}], [${c}, ${d}]] is:`,
        o, a:ans, e:`det = (${a})(${d}) − (${b})(${c}) = ${a * d} − (${b * c}) = ${det}.` };
    },
    // Level 2 (JEE Main)
    () => {
      const r1 = rInt(-8, 10), r2 = rInt(-8, 10);
      if (r1 === r2) return null;
      const s = r1 + r2, p = r1 * r2;
      const val = s * s - 2 * p;
      const { o, a: ans } = makeOpts(val, [s * s + 2 * p, s * s - p, Math.abs(s * p) || val + 4, val + 2 * p || val + 6], "", 0);
      const bTerm = s === 0 ? "" : (s > 0 ? ` − ${s}x` : ` + ${-s}x`);
      const cTerm = p === 0 ? "" : (p > 0 ? ` + ${p}` : ` − ${-p}`);
      return { s:"Maths", c:"Quadratic Equations", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`If α and β are the roots of x²${bTerm}${cTerm} = 0, then the value of α² + β² is:`,
        o, a:ans, e:`α + β = ${s}, αβ = ${p}. α² + β² = (α + β)² − 2αβ = ${s * s} − ${2 * p} = ${val}.` };
    },
    () => {
      const a = rInt(1, 15), d = rInt(2, 9), n = rInt(6, 25);
      const an = a + (n - 1) * d;
      const { o, a: ans } = makeOpts(an, [a + n * d, a + (n - 2) * d, an + d, an - a], "", 0);
      return { s:"Maths", c:"Sequences & Series", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`In an arithmetic progression with first term ${a} and common difference ${d}, the ${n}th term is:`,
        o, a:ans, e:`a_n = a + (n − 1)d = ${a} + ${n - 1} × ${d} = ${an}.` };
    },
    () => {
      const a = rInt(1, 12), rDen = rInt(2, 7);
      const sum = a / (1 - 1 / rDen);
      const { o, a: ans } = makeOpts(sum, [a * rDen, a / (1 + 1 / rDen), sum / 2, sum + a], "", 2);
      return { s:"Maths", c:"Sequences & Series", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The sum of the infinite geometric series ${a} + ${a}/${rDen} + ${a}/${rDen * rDen} + … is:`,
        o, a:ans, e:`S_∞ = a / (1 − r) = ${a} / (1 − 1/${rDen}) = ${fmt(sum, 2)}.` };
    },
    () => {
      const a = rInt(1, 8), b = rInt(1, 12), x0 = rInt(1, 6);
      const slope = 2 * a * x0 + b;
      const { o, a: ans } = makeOpts(slope, [a * x0 * x0 + b * x0, 2 * a * x0, a * x0 + b, slope + a], "", 0);
      return { s:"Maths", c:"Application of Derivatives", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The slope of the tangent to the curve y = ${a}x² + ${b}x at x = ${x0} is:`,
        o, a:ans, e:`dy/dx = ${2 * a}x + ${b}. At x = ${x0}, slope = ${2 * a}(${x0}) + ${b} = ${slope}.` };
    },
    () => {
      const k = rInt(1, 9), b = rInt(1, 6);
      const val = (k * Math.pow(b, 3)) / 3;
      const { o, a: ans } = makeOpts(val, [k * b * b, (k * b * b) / 2, k * Math.pow(b, 3), val * 2], "", 2);
      return { s:"Maths", c:"Integration", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The value of the definite integral ∫₀^${b} ${k}x² dx is:`,
        o, a:ans, e:`∫₀^${b} ${k}x² dx = [${k}x³/3]₀^${b} = ${k}(${b}³)/3 = ${fmt(val, 2)}.` };
    },
    () => {
      const a1 = rInt(-6, 6), a2 = rInt(-6, 6), a3 = rInt(-6, 6);
      const b1 = rInt(-6, 6), b2 = rInt(-6, 6), b3 = rInt(-6, 6);
      const dot = a1 * b1 + a2 * b2 + a3 * b3;
      const { o, a: ans } = makeOpts(dot, [dot + 2, -dot || 3, a1 + b1 + a2 + b2 + a3 + b3, dot * 2 || 4], "", 0);
      return { s:"Maths", c:"Vectors", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`The dot product of vectors a = (${a1}, ${a2}, ${a3}) and b = (${b1}, ${b2}, ${b3}) is:`,
        o, a:ans, e:`a·b = (${a1})(${b1}) + (${a2})(${b2}) + (${a3})(${b3}) = ${dot}.` };
    },
    () => {
      const detA = rInt(2, 9), k = rInt(2, 5), n = pick([2, 3]);
      const val = Math.pow(k, n) * detA;
      const { o, a: ans } = makeOpts(val, [k * detA, Math.pow(k, n - 1) * detA, Math.pow(detA, k), val * k], "", 0);
      return { s:"Maths", c:"Matrices & Determinants", lvl:2, pyq:true, yr:"PYQ Pattern",
        q:`If A is a ${n}×${n} matrix with |A| = ${detA}, then the value of |${k}A| is:`,
        o, a:ans, e:`For an n×n matrix, |kA| = kⁿ|A| = ${k}^${n} × ${detA} = ${val}.` };
    },
    // Level 3 (JEE Advanced)
    () => {
      const n = rInt(5, 11), r = rInt(2, n - 2);
      const fact = (x) => { let f = 1; for (let i = 2; i <= x; i++) f *= i; return f; };
      const comb = Math.round(fact(n) / (fact(r) * fact(n - r)));
      const aCoeff = rInt(1, 4);
      const coeff = comb * Math.pow(aCoeff, r);
      const { o, a: ans } = makeOpts(coeff, [comb, comb * aCoeff, Math.round(coeff / 2), coeff * aCoeff], "", 0);
      return { s:"Maths", c:"Binomial Theorem", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`The coefficient of x^${r} in the binomial expansion of (1 + ${aCoeff}x)^${n} is:`,
        o, a:ans, e:`T_{r+1} has coefficient C(${n},${r}) · ${aCoeff}^${r} = ${comb} × ${Math.pow(aCoeff, r)} = ${coeff}.` };
    },
    () => {
      const A = rInt(1, 6), B = rInt(1, 6), C = rInt(1, 6);
      const d1 = rInt(1, 15), d2 = d1 + rInt(2, 18);
      const dist = (d2 - d1) / Math.hypot(A, B, C);
      const { o, a: ans } = makeOpts(dist, [(d2 - d1) / (A + B + C), (d2 + d1) / Math.hypot(A, B, C), dist * 2, dist / 2], "", 2);
      return { s:"Maths", c:"3D Geometry", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`The perpendicular distance between the parallel planes ${A}x + ${B}y + ${C}z = ${d1} and ${A}x + ${B}y + ${C}z = ${d2} is:`,
        o, a:ans, e:`d = |d₂ − d₁| / √(A² + B² + C²) = |${d2} − ${d1}| / √(${A * A + B * B + C * C}) = ${fmt(dist, 2)}.` };
    },
    () => {
      const a = rInt(1, 5), b = rInt(2, 12), c = rInt(1, 10);
      const xMax = b / (2 * a);
      const yMax = -a * xMax * xMax + b * xMax + c;
      const { o, a: ans } = makeOpts(yMax, [c, yMax + a, xMax, yMax - b], "", 2);
      return { s:"Maths", c:"Application of Derivatives", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`The maximum value of the function f(x) = −${a}x² + ${b}x + ${c} for all real x is:`,
        o, a:ans, e:`f'(x) = −${2 * a}x + ${b} = 0 ⇒ x = ${fmt(xMax, 2)}. Since f''(x) < 0, f_max = f(${fmt(xMax, 2)}) = ${fmt(yMax, 2)}.` };
    },
    () => {
      const detA = rInt(2, 10), n = pick([3, 4]);
      const val = Math.pow(detA, n - 1);
      const { o, a: ans } = makeOpts(val, [detA, Math.pow(detA, n), detA * (n - 1), val * detA], "", 0);
      return { s:"Maths", c:"Matrices & Determinants", lvl:3, pyq:true, yr:"PYQ Pattern",
        q:`If A is a non-singular ${n}×${n} matrix with |A| = ${detA}, then |adj(A)| equals:`,
        o, a:ans, e:`|adj(A)| = |A|^(n−1) = ${detA}^${n - 1} = ${val}.` };
    }
  ];

  // Weighted pools to achieve wise JEE difficulty distribution (~25% L1, ~55% L2, ~20% L3)
  const ALL_TEMPLATES = [...PHY_TEMPLATES, ...CHE_TEMPLATES, ...MAT_TEMPLATES];
  const L1_T = ALL_TEMPLATES.filter((_, i) => [0,1,2,3, 17,18,19, 29,30,31].includes(i));
  const L2_T = ALL_TEMPLATES.filter((_, i) => [4,5,6,7,8,9,10,11,12, 20,21,22,23,24,25, 32,33,34,35,36,37,38].includes(i));
  const L3_T = ALL_TEMPLATES.filter((_, i) => [13,14,15,16, 26,27,28, 39,40,41,42].includes(i));

  const seenQ = new Set(QUESTIONS.map((q) => q.q));
  const TARGET_GENERATED = 20000;
  let generated = 0;
  let guard = 0;

  while (generated < TARGET_GENERATED && guard < 120000) {
    guard++;
    const roll = rng();
    const bucket = roll < 0.25 ? L1_T : (roll < 0.80 ? L2_T : L3_T);
    const fn = pick(bucket);
    const item = fn();
    if (!item || seenQ.has(item.q)) continue;
    seenQ.add(item.q);
    item.tplId = "g" + ALL_TEMPLATES.indexOf(fn);
    QUESTIONS.push(item);
    generated++;
  }
})();


/* ============================================================
   JEE MAIN SECTION-B NUMERICAL (INTEGER-TYPE) QUESTIONS + HINTS
   Format: { type:"num", s, c, lvl, pyq, yr, q, ans: number, h: hint, e: explanation }
   ============================================================ */
(function addNumericalQuestions() {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(99002027);
  const rInt = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

  const NUM_TEMPLATES = [
    () => {
      const u = rInt(5, 30), a = rInt(2, 10), t = rInt(2, 12);
      const s = u * t + 0.5 * a * t * t;
      if (!Number.isInteger(s)) return null;
      return { type:"num", s:"Physics", c:"Kinematics", lvl:2, pyq:true, yr:"Section B",
        q:`[Numerical] A particle starts with initial velocity ${u} m/s and uniform acceleration ${a} m/s². Find the distance (in metres) covered in ${t} s.`,
        ans: s, h:`Use the second equation of motion: s = ut + ½at².`,
        e:`s = (${u})(${t}) + ½(${a})(${t}²) = ${u*t} + ${0.5*a*t*t} = ${s} m.` };
    },
    () => {
      const m = rInt(2, 15), v = rInt(2, 12) * 2;
      const ke = 0.5 * m * v * v;
      return { type:"num", s:"Physics", c:"Work, Energy & Power", lvl:1, pyq:true, yr:"Section B",
        q:`[Numerical] A block of mass ${m} kg moves at ${v} m/s. Calculate its kinetic energy (in Joules).`,
        ans: ke, h:`Kinetic energy is given by KE = ½mv².`,
        e:`KE = ½ × ${m} × ${v}² = ${ke} J.` };
    },
    () => {
      const R = rInt(2, 20), I = rInt(1, 10), t = rInt(2, 20);
      const H = I * I * R * t;
      return { type:"num", s:"Physics", c:"Current Electricity", lvl:2, pyq:true, yr:"Section B",
        q:`[Numerical] A ${R} Ω resistor carries ${I} A for ${t} s. Find the heat produced (in Joules).`,
        ans: H, h:`Apply Joule's law of heating: H = I²Rt.`,
        e:`H = (${I}²)(${R})(${t}) = ${H} J.` };
    },
    () => {
      const n = rInt(2, 8);
      const maxE = 2 * n * n;
      return { type:"num", s:"Chemistry", c:"Atomic Structure", lvl:1, pyq:true, yr:"Section B",
        q:`[Numerical] Find the maximum number of electrons in the shell with principal quantum number n = ${n}.`,
        ans: maxE, h:`The capacity of shell n is 2n².`,
        e:`Maximum electrons = 2 × ${n}² = ${maxE}.` };
    },
    () => {
      const n = rInt(3, 7), l = rInt(0, Math.min(3, n - 1));
      const sub = ["s","p","d","f"][l];
      const nodes = n - l - 1;
      return { type:"num", s:"Chemistry", c:"Atomic Structure", lvl:2, pyq:true, yr:"Section B",
        q:`[Numerical] How many radial nodes are present in a ${n}${sub} orbital?`,
        ans: nodes, h:`Radial nodes = n − l − 1 (where s=0, p=1, d=2, f=3).`,
        e:`For ${n}${sub}: n = ${n}, l = ${l} ⇒ radial nodes = ${n} − ${l} − 1 = ${nodes}.` };
    },
    () => {
      const a = rInt(1, 8), b = rInt(1, 10), c = rInt(1, 9), d = rInt(1, 10);
      const det = a * d - b * c;
      return { type:"num", s:"Maths", c:"Matrices & Determinants", lvl:2, pyq:true, yr:"Section B",
        q:`[Numerical] Evaluate the determinant of [[${a}, ${b}], [${c}, ${d}]].`,
        ans: det, h:`For a 2×2 matrix [[a,b],[c,d]], det = ad − bc.`,
        e:`det = (${a})(${d}) − (${b})(${c}) = ${a*d} − ${b*c} = ${det}.` };
    },
    () => {
      const r1 = rInt(1, 9), r2 = rInt(1, 9);
      const s = r1 + r2, p = r1 * r2;
      const val = r1 * r1 + r2 * r2;
      return { type:"num", s:"Maths", c:"Quadratic Equations", lvl:2, pyq:true, yr:"Section B",
        q:`[Numerical] If α and β are the roots of x² − ${s}x + ${p} = 0, find the value of α² + β².`,
        ans: val, h:`Use Vieta's formulas: α² + β² = (α + β)² − 2αβ.`,
        e:`α + β = ${s}, αβ = ${p} ⇒ α² + β² = ${s*s} − ${2*p} = ${val}.` };
    },
    () => {
      const n = rInt(3, 12);
      const sum = (n * (n + 1) * (2 * n + 1)) / 6;
      return { type:"num", s:"Maths", c:"Sequences & Series", lvl:3, pyq:true, yr:"Section B",
        q:`[Numerical] Find the sum of squares of the first ${n} natural numbers (1² + 2² + … + ${n}²).`,
        ans: sum, h:`Use Σn² = n(n + 1)(2n + 1) / 6.`,
        e:`Σn² = ${n}(${n+1})(${2*n+1})/6 = ${sum}.` };
    }
  ];

  const seen = new Set(QUESTIONS.map((q) => q.q));
  let added = 0, guard = 0;
  while (added < 600 && guard < 6000) {
    guard++;
    const fn = NUM_TEMPLATES[Math.floor(rng() * NUM_TEMPLATES.length)];
    const item = fn();
    if (!item || seen.has(item.q)) continue;
    seen.add(item.q);
    item.tplId = "n" + NUM_TEMPLATES.indexOf(fn);
    QUESTIONS.push(item);
    added++;
  }
})();

/* Data sanity: fix the two intentionally-flagged items (kept simple & explicit) */
/* Append only: saved progress is keyed by position. */
QUESTIONS.push(
  {"s": "Physics", "c": "Laws of Motion", "lvl": 3, "pyq": false, "q": "A string fixed to the ceiling passes under a light movable pulley carrying mass m, then over a fixed pulley to a free end holding mass m. The acceleration of the free-end mass is:", "e": "Constraint a1 = 2a2. mg − T = 2m·a2 and 2T − mg = m·a2 give a2 = g/5, so a1 = 2g/5.", "o": ["2g/5", "g/5", "g/3", "zero"], "a": 0},
  {"s": "Physics", "c": "Work, Energy & Power", "lvl": 2, "pyq": false, "q": "A ball of mass m hits a stationary ball of mass 2m head-on with e = 1/2. The fraction of kinetic energy lost is:", "e": "The first ball stops and the second moves at u/2.", "o": ["1/4", "1/2", "3/4", "1/3"], "a": 1},
  {"s": "Physics", "c": "Rotational Motion", "lvl": 2, "pyq": false, "q": "A solid sphere rolling without slipping at speed v goes up an incline. Its maximum height is:", "e": "mgh = ½mv²(1 + 2/5).", "o": ["v²/2g", "5v²/7g", "7v²/10g", "v²/5g"], "a": 2},
  {"s": "Physics", "c": "Rotational Motion", "lvl": 3, "pyq": false, "q": "A uniform block, base 10 cm and height 20 cm, rests on an incline with μ = 0.6. As the angle increases, it first:", "e": "Toppling needs tanθ > 0.5, reached before 0.6.", "o": ["slides at tan⁻¹0.6", "topples at tan⁻¹2", "slides at tan⁻¹0.5", "topples at tan⁻¹0.5"], "a": 3},
  {"s": "Physics", "c": "Electrostatics", "lvl": 2, "pyq": false, "q": "A capacitor C charged to V is disconnected and joined to an uncharged capacitor 2C. The energy lost is:", "e": "Initial CV²/2, final CV²/6.", "o": ["CV²/3", "CV²/6", "CV²/2", "2CV²/3"], "a": 0},
  {"s": "Physics", "c": "Electrostatics", "lvl": 3, "pyq": false, "q": "A charge q sits at a corner of a cube. The flux through one face not touching the charge is:", "e": "The cube gets q/8ε₀, shared by three far faces.", "o": ["q/8ε₀", "q/24ε₀", "q/6ε₀", "q/48ε₀"], "a": 1},
  {"s": "Physics", "c": "Magnetism", "lvl": 3, "pyq": false, "q": "The magnetic field at the centre of a square loop of side a carrying current I is:", "e": "Four finite wires at distance a/2, each √2μ₀I/2πa.", "o": ["√2μ₀I/2πa", "μ₀I/2a", "2√2μ₀I/πa", "4√2μ₀I/πa"], "a": 2},
  {"s": "Physics", "c": "Optics", "lvl": 3, "pyq": false, "q": "A plano-convex lens (μ = 1.5, R = 30 cm) has its plane face silvered. It acts as a concave mirror of focal length:", "e": "Light crosses the lens twice: f = 60/2.", "o": ["60 cm", "15 cm", "10 cm", "30 cm"], "a": 3},
  {"s": "Physics", "c": "Modern Physics", "lvl": 3, "pyq": false, "q": "For hydrogen, the ratio of the longest Lyman wavelength to the longest Balmer wavelength is:", "e": "(5/36) ÷ (3/4) = 5/27.", "o": ["5/27", "27/5", "1/4", "4/9"], "a": 0},
  {"s": "Chemistry", "c": "Mole Concept & Stoichiometry", "lvl": 2, "pyq": false, "q": "10 g of H₂ reacts with 64 g of O₂. Mass of water formed in grams:", "e": "O₂ (2 mol) is limiting: 4 mol water.", "type": "num", "ans": 72},
  {"s": "Chemistry", "c": "Equilibrium", "lvl": 2, "pyq": false, "q": "100 mL of 0.2 M CH₃COOH (pKa 4.74) is mixed with 50 mL of 0.2 M NaOH. The pH is:", "e": "Half neutralisation gives pH = pKa.", "o": ["4.44", "5.04", "4.74", "8.72"], "a": 2},
  {"s": "Chemistry", "c": "Equilibrium", "lvl": 3, "pyq": false, "q": "The molar solubility of Ag₂CrO₄ (solubility product K) in 0.1 M AgNO₃ is:", "e": "s = K/(0.1)².", "o": ["10K", "25K", "(K/4)^(1/3)", "100K"], "a": 3},
  {"s": "Chemistry", "c": "Chemical Kinetics", "lvl": 2, "pyq": false, "q": "A first-order reaction is 75% complete in 32 min. Minutes needed for 93.75% completion:", "e": "Half-life is 16 min; four are needed.", "type": "num", "ans": 64},
  {"s": "Chemistry", "c": "Redox & Electrochemistry", "lvl": 2, "pyq": false, "q": "For Zn|Zn²⁺(0.1 M)||Cu²⁺(0.001 M)|Cu with E° = 1.10 V, the cell emf is:", "e": "E = 1.10 − (0.059/2)log(100).", "o": ["1.16 V", "1.04 V", "0.98 V", "1.10 V"], "a": 1},
  {"s": "Chemistry", "c": "Thermodynamics", "lvl": 3, "pyq": false, "q": "An ideal gas doubles its volume isothermally. Work against a constant external pressure equal to the final pressure, divided by reversible work, is:", "e": "(RT/2)/(RT ln2) = 0.72.", "o": ["1.39", "0.50", "0.72", "1.00"], "a": 2},
  {"s": "Chemistry", "c": "Organic Chemistry Basics", "lvl": 2, "pyq": false, "q": "Which bromide undergoes SN1 hydrolysis fastest?", "e": "Two phenyl rings stabilise its carbocation.", "o": ["C₆H₅CH₂Br", "(CH₃)₂CHBr", "CH₃Br", "(C₆H₅)₂CHBr"], "a": 3},
  {"s": "Chemistry", "c": "Organic Chemistry Basics", "lvl": 2, "pyq": false, "q": "Which does NOT undergo the Cannizzaro reaction?", "e": "It has α-hydrogens, so it gives aldol.", "o": ["CH₃CHO", "HCHO", "C₆H₅CHO", "(CH₃)₃CCHO"], "a": 0},
  {"s": "Maths", "c": "Quadratic Equations", "lvl": 3, "pyq": false, "q": "Both roots of x² − 2kx + k² + k − 5 = 0 are less than 5. Then k lies in:", "e": "D ≥ 0: k ≤ 5; vertex: k < 5; f(5) > 0: k < 4 or k > 5.", "o": ["(−∞, 5]", "(−∞, 4)", "(4, 5)", "(5, ∞)"], "a": 1},
  {"s": "Maths", "c": "Binomial Theorem", "lvl": 3, "pyq": false, "q": "The remainder when 7¹⁰³ is divided by 25 is:", "e": "7⁴ ≡ 1 (mod 25), so it equals 7³ ≡ 18.", "type": "num", "ans": 18},
  {"s": "Maths", "c": "Complex Numbers", "lvl": 2, "pyq": false, "q": "If |z − 3 − 4i| = 2, the product of the maximum and minimum of |z| is:", "e": "7 × 3 = 21.", "type": "num", "ans": 21},
  {"s": "Maths", "c": "Integration", "lvl": 3, "pyq": false, "q": "∫₀^π x sin x/(1 + cos²x) dx equals:", "e": "King’s property gives (π/2)(π/2).", "o": ["π²/4", "π²/2", "π/4", "π²/8"], "a": 0},
  {"s": "Maths", "c": "Integration", "lvl": 2, "pyq": false, "q": "∫₀^(π/2) sin⁴x cos²x dx equals:", "e": "Wallis: (3·1·1)/(6·4·2) × π/2.", "o": ["π/16", "π/32", "1/16", "3π/16"], "a": 1},
  {"s": "Maths", "c": "Differential Equations", "lvl": 2, "pyq": false, "q": "If y′ + y/x = x² and y(1) = 1, then y(2) is:", "e": "xy = x⁴/4 + 3/4.", "o": ["2", "17/8", "19/8", "19/4"], "a": 2},
  {"s": "Maths", "c": "3D Geometry", "lvl": 3, "pyq": false, "q": "Shortest distance between r = (1,2,3) + t(2,3,4) and r = (2,4,5) + s(3,4,5):", "e": "d₁×d₂ = (−1,2,−1); dot with (1,2,2) is 1.", "o": ["1/√3", "√6", "0", "1/√6"], "a": 3},
  {"s": "Maths", "c": "Probability", "lvl": 2, "pyq": false, "q": "A disease affects 1%. A test is 99% sensitive and 95% specific. P(disease | positive) is:", "e": "0.0099/(0.0099 + 0.0495) = 1/6.", "o": ["1/6", "99/100", "19/20", "1/5"], "a": 0},
  {"s": "Maths", "c": "Conic Sections", "lvl": 2, "pyq": false, "q": "The tangent to y² = 8x with slope 2 is:", "e": "y = mx + a/m with a = 2.", "o": ["y = 2x + 4", "y = 2x + 1", "y = 2x + 1/2", "y = 2x − 1"], "a": 1}
);
QUESTIONS.push(
  {"s": "Physics", "c": "Laws of Motion", "lvl": 3, "pyq": false, "q": "A 6 kg block on a table (μ = 0.5) is tied over a pulley to a hanging 4 kg block. With g = 10 m/s², the string tension is:", "e": "a = (40 − 30)/10 = 1 m/s², T = 4(10 − 1).", "o": ["36 N", "40 N", "30 N", "24 N"], "a": 0},
  {"s": "Physics", "c": "Laws of Motion", "lvl": 2, "pyq": false, "q": "A block rests relative to a smooth 37° wedge that accelerates horizontally (g = 10 m/s²). The wedge’s acceleration is:", "e": "a = g tan37°.", "o": ["6 m/s²", "7.5 m/s²", "8 m/s²", "13.3 m/s²"], "a": 1},
  {"s": "Physics", "c": "Laws of Motion", "lvl": 3, "pyq": false, "q": "A shell of range R splits into equal halves at its highest point. One half drops vertically. The other lands at distance:", "e": "The centre of mass still lands at R.", "o": ["R", "2R", "3R/2", "5R/4"], "a": 2},
  {"s": "Physics", "c": "Work, Energy & Power", "lvl": 3, "pyq": false, "q": "A bullet of mass m and speed v embeds in a hanging block of mass 9m. The block rises by:", "e": "Momentum gives v/10, then energy.", "o": ["v²/2g", "v²/20g", "v²/18g", "v²/200g"], "a": 3},
  {"s": "Physics", "c": "Rotational Motion", "lvl": 3, "pyq": false, "q": "A uniform rod of length L, hinged at one end, is released from horizontal. Its angular speed when vertical is:", "e": "mgL/2 = ½(mL²/3)ω².", "o": ["√(3g/L)", "√(2g/L)", "√(6g/L)", "√(g/L)"], "a": 0},
  {"s": "Physics", "c": "Electrostatics", "lvl": 3, "pyq": false, "q": "A dielectric slab (K = 3) fills half the gap thickness of a capacitor C over the full plate area. The new capacitance is:", "e": "Two capacitors in series: 2KC/(K + 1).", "o": ["2C", "1.5C", "3C", "0.75C"], "a": 1},
  {"s": "Physics", "c": "Electrostatics", "lvl": 2, "pyq": false, "q": "Five 2 μF capacitors form a Wheatstone bridge. The equivalent capacitance across the input terminals is:", "e": "The bridge is balanced; two 1 μF branches in parallel.", "o": ["10 μF", "2.5 μF", "2 μF", "0.4 μF"], "a": 2},
  {"s": "Physics", "c": "Magnetism", "lvl": 2, "pyq": false, "q": "A long wire has a semicircular bend of radius R, its straight parts in line with the diameter. B at the centre is:", "e": "Only the semicircle contributes.", "o": ["μ₀I/2R", "μ₀I/4πR", "zero", "μ₀I/4R"], "a": 3},
  {"s": "Physics", "c": "Magnetism", "lvl": 3, "pyq": false, "q": "A straight wire of length 2a carries current I. B at distance a from its midpoint, on the perpendicular, is:", "e": "(μ₀I/4πa)(2 sin45°).", "o": ["μ₀I/(2√2πa)", "μ₀I/(2πa)", "μ₀I/(4√2πa)", "√2μ₀I/(πa)"], "a": 0},
  {"s": "Physics", "c": "Optics", "lvl": 3, "pyq": false, "q": "A parallel beam meets a convex lens (f = 30 cm), then 10 cm behind it a concave lens (f = 20 cm). The final image is:", "e": "The virtual object sits at the concave lens’s focus.", "o": ["60 cm before the second lens", "at infinity", "10 cm beyond it", "12 cm beyond it"], "a": 1},
  {"s": "Physics", "c": "Modern Physics", "lvl": 2, "pyq": false, "q": "The photon energy for the n = 4 → 2 transition in He⁺ is:", "e": "13.6 × 4 × (1/4 − 1/16).", "o": ["2.55 eV", "40.8 eV", "10.2 eV", "5.1 eV"], "a": 2},
  {"s": "Physics", "c": "Modern Physics", "lvl": 3, "pyq": false, "q": "Light of wavelength λ gives stopping potential 3V; wavelength 2λ gives V. The threshold wavelength is:", "e": "Subtracting the two equations gives φ = hc/4λ.", "o": ["3λ", "6λ", "8λ/3", "4λ"], "a": 3},
  {"s": "Chemistry", "c": "Mole Concept & Stoichiometry", "lvl": 2, "pyq": false, "q": "25 g of 80% pure CaCO₃ is fully decomposed. The CO₂ volume at STP (22.4 L/mol) is:", "e": "0.2 mol of CaCO₃ gives 0.2 mol CO₂.", "o": ["4.48 L", "5.60 L", "2.24 L", "11.2 L"], "a": 0},
  {"s": "Chemistry", "c": "Equilibrium", "lvl": 2, "pyq": false, "q": "50 mL of 0.1 M HCl is added to 50 mL of 0.2 M NH₃ (pKb 4.74). The pH is:", "e": "Equal NH₃ and NH₄⁺, so pOH = pKb.", "o": ["4.74", "9.26", "7.00", "11.13"], "a": 1},
  {"s": "Chemistry", "c": "Equilibrium", "lvl": 3, "pyq": false, "q": "The pH of 0.1 M CH₃COONa (pKa 4.74) at 25 °C is:", "e": "pH = 7 + ½(4.74 − 1).", "o": ["5.13", "9.37", "8.87", "7.00"], "a": 2},
  {"s": "Chemistry", "c": "Chemical Kinetics", "lvl": 3, "pyq": false, "q": "A rate constant doubles from 300 K to 310 K. The activation energy is:", "e": "Ea = R ln2 × 300 × 310/10.", "o": ["23.3 kJ/mol", "5.36 kJ/mol", "107 kJ/mol", "53.6 kJ/mol"], "a": 3},
  {"s": "Chemistry", "c": "Chemical Kinetics", "lvl": 3, "pyq": false, "q": "For a second-order reaction with one reactant, t(75%)/t(50%) equals:", "e": "1/[A] rises linearly with time.", "o": ["3", "2", "1.5", "4"], "a": 0},
  {"s": "Chemistry", "c": "Redox & Electrochemistry", "lvl": 2, "pyq": false, "q": "9.65 A passes through CuSO₄ solution for 1000 s. Copper deposited (M = 63.5) is:", "e": "0.1 F deposits 0.05 mol of Cu.", "o": ["6.35 g", "3.18 g", "1.59 g", "0.318 g"], "a": 1},
  {"s": "Chemistry", "c": "Redox & Electrochemistry", "lvl": 3, "pyq": false, "q": "The emf of Pt|H₂|H⁺(pH 3)||H⁺(pH 1)|H₂|Pt, both gases at 1 bar, is:", "e": "E = 0.059 × (3 − 1).", "o": ["+0.059 V", "−0.118 V", "+0.118 V", "+0.236 V"], "a": 2},
  {"s": "Chemistry", "c": "Thermodynamics", "lvl": 2, "pyq": false, "q": "One mole of ideal gas doubles its volume by adiabatic free expansion. Which is correct?", "e": "No work or heat, but entropy rises.", "o": ["ΔT = 0, ΔS = 0", "ΔT < 0, ΔS = 0", "ΔT < 0, ΔS = R ln2", "ΔT = 0, ΔS = R ln2"], "a": 3},
  {"s": "Chemistry", "c": "Thermodynamics", "lvl": 3, "pyq": false, "q": "A monatomic ideal gas at T expands reversibly and adiabatically to 8 times its volume. Final temperature:", "e": "TV^(2/3) is constant.", "o": ["T/4", "T/8", "T/2", "T/32"], "a": 0},
  {"s": "Chemistry", "c": "Organic Chemistry Basics", "lvl": 2, "pyq": false, "q": "(R)-2-bromooctane reacts with NaOH by SN2. The main product is:", "e": "SN2 inverts the configuration.", "o": ["(R)-octan-2-ol", "(S)-octan-2-ol", "racemic octan-2-ol", "oct-2-ene only"], "a": 1},
  {"s": "Chemistry", "c": "Organic Chemistry Basics", "lvl": 3, "pyq": false, "q": "2-Bromo-2-methylbutane with potassium tert-butoxide gives mainly:", "e": "A bulky base gives the Hofmann alkene.", "o": ["2-methylbut-2-ene", "2-methylbutan-2-ol", "2-methylbut-1-ene", "3-methylbut-1-ene"], "a": 2},
  {"s": "Chemistry", "c": "Organic Chemistry Basics", "lvl": 3, "pyq": false, "q": "Acid-catalysed dehydration of 3,3-dimethylbutan-2-ol gives mainly:", "e": "A methyl shift forms a tertiary carbocation.", "o": ["3,3-dimethylbut-1-ene", "2,3-dimethylbut-1-ene", "hex-2-ene", "2,3-dimethylbut-2-ene"], "a": 3},
  {"s": "Maths", "c": "Quadratic Equations", "lvl": 3, "pyq": false, "q": "1 lies between the roots of x² − (a+1)x + a² + a − 8 = 0 when a is in:", "e": "f(1) < 0 gives a² < 8.", "o": ["(−2√2, 2√2)", "(−3, 3)", "(2√2, ∞)", "(−∞, −2√2)"], "a": 0},
  {"s": "Maths", "c": "Complex Numbers", "lvl": 3, "pyq": false, "q": "The locus of z with arg((z−1)/(z+1)) = π/2 is:", "e": "Test z = i.", "o": ["the whole circle |z| = 1", "upper semicircle of |z| = 1", "lower semicircle of |z| = 1", "the imaginary axis"], "a": 1},
  {"s": "Maths", "c": "Binomial Theorem", "lvl": 2, "pyq": false, "q": "The remainder when 5⁹⁹ is divided by 13 is:", "e": "5⁴ ≡ 1, so it equals 5³ ≡ 8.", "type": "num", "ans": 8},
  {"s": "Maths", "c": "Conic Sections", "lvl": 2, "pyq": false, "q": "The normal to y² = 4x with slope 1 is:", "e": "y = mx − 2am − am³.", "o": ["y = x + 1", "y = x + 3", "y = x − 1", "y = x − 3"], "a": 3},
  {"s": "Maths", "c": "Integration", "lvl": 2, "pyq": false, "q": "Evaluate ∫₂⁸ √(10−x)/(√x + √(10−x)) dx.", "e": "King’s property: half the interval length.", "type": "num", "ans": 3},
  {"s": "Maths", "c": "Integration", "lvl": 3, "pyq": false, "q": "∫₋₁¹ x²/(1 + eˣ) dx equals:", "e": "Pair x with −x to get ∫₀¹ x² dx.", "o": ["2/3", "1/3", "0", "1/6"], "a": 1},
  {"s": "Maths", "c": "Differential Equations", "lvl": 3, "pyq": false, "q": "If dy/dx = (x+y)/x and y(1) = 0, then y(e) is:", "e": "The solution is y = x ln x.", "o": ["2e", "1", "e", "e + 1"], "a": 2},
  {"s": "Maths", "c": "Vectors", "lvl": 2, "pyq": false, "q": "Unit vectors a, b, c satisfy a + b + c = 0. Then a·b + b·c + c·a is:", "e": "Square both sides.", "o": ["3/2", "0", "−3", "−3/2"], "a": 3},
  {"s": "Maths", "c": "3D Geometry", "lvl": 3, "pyq": false, "q": "The image of (1,2,3) in the plane x + y + z = 3 is:", "e": "Move twice the distance to the foot, (0,1,2).", "o": ["(−1, 0, 1)", "(0, 1, 2)", "(3, 4, 5)", "(1, 0, −1)"], "a": 0},
  {"s": "Maths", "c": "Probability", "lvl": 2, "pyq": false, "q": "Bag A has 3 red, 2 black; bag B has 1 red, 4 black. A random bag yields red. P(it was A) is:", "e": "(3/5)/(3/5 + 1/5).", "o": ["3/5", "3/4", "1/2", "3/10"], "a": 1},
  {"s": "Maths", "c": "Probability", "lvl": 3, "pyq": false, "q": "Of 3 coins one is double-headed. A random coin shows heads twice. P(it is double-headed) is:", "e": "(1/3)/(1/3 + 2/3 × 1/4).", "o": ["1/3", "1/2", "2/3", "4/5"], "a": 2},
  {"s": "Physics", "c": "Laws of Motion", "lvl": 3, "pyq": false, "q": "A monkey of mass m climbs a light rope with upward acceleration g/4. The rope tension is:", "e": "T − mg = mg/4.", "o": ["3mg/4", "mg/4", "mg", "5mg/4"], "a": 3}
);
QUESTIONS.forEach((q, i) => { q.id = i; q.tplId = q.tplId || "s" + i; });

/* One question per template before any template repeats; unseen, then oldest-seen, first. */
function pickFresh(pool, n, recentTpl = [], recentIds = []) {
  const last = new Map(recentTpl.map((t, i) => [t, i]));
  const seen = new Set(recentIds);
  const groups = new Map();
  pool.forEach((q) => { if (!groups.has(q.tplId)) groups.set(q.tplId, []); groups.get(q.tplId).push(q); });
  const age = (t) => (last.has(t) ? last.get(t) : -1);
  const order = [...groups.keys()].sort((a, b) => age(a) - age(b));
  groups.forEach((g) => g.sort((a, b) => seen.has(b.id) - seen.has(a.id))); // unseen ids are popped first
  const out = [];
  let took = true;
  while (took && out.length < n) {
    took = false;
    for (const t of order) {
      if (out.length >= n) break;
      const g = groups.get(t);
      if (g.length) { out.push(g.pop()); took = true; }
    }
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { QUESTIONS, pickFresh };
