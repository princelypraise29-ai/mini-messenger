(() => {
  window.A3D_WORLDS = {
    street: { id: "street", icon: "🏙️", name: "City Street" },
    restaurant: { id: "restaurant", icon: "🍽️", name: "Restaurant" },
    park: { id: "park", icon: "🌳", name: "Lakeside Park" },
    house: { id: "house", icon: "🏠", name: "Living Room" },
    beach: { id: "beach", icon: "🏖️", name: "Sunset Beach" },
    rooftop: { id: "rooftop", icon: "🌃", name: "Rooftop" }
  };

  window.A3D_ACTIVITIES = [
    { id: "hold_hands", icon: "🤝", label: "Hold Hands", dur: 15000 },
    { id: "walk", icon: "🚶", label: "Walk Street Together", dur: 15000 },
    { id: "dance_together", icon: "💃", label: "Dance Together", dur: 15000 },
    { id: "hug", icon: "🤗", label: "Embrace / Hug", dur: 6000 },
    { id: "eat", icon: "🍽️", label: "Eat Together", dur: 12000 },
    { id: "drink", icon: "🥂", label: "Drink & Toast", dur: 8000 },
    { id: "sit_chill", icon: "🛋️", label: "Sit Together", dur: 18000 },
    { id: "high_five", icon: "🙌", label: "High-Five", dur: 4000 },
    { id: "selfie", icon: "🤳", label: "Pose for Selfie", dur: 7000 },
    { id: "stargaze", icon: "✨", label: "Stargaze", dur: 12000 },
    { id: "wave", icon: "👋", label: "Wave Hello", dur: 3500 },
    { id: "laugh", icon: "😂", label: "Laugh Together", dur: 4000 },
    { id: "applaud", icon: "👏", label: "Clap & Cheer", dur: 4500 },
    { id: "bow", icon: "🙇", label: "Respectful Bow", dur: 3500 },
    { id: "jump_joy", icon: "🎉", label: "Jump for Joy", dur: 4500 },
    { id: "heart_pose", icon: "🫶", label: "Heart Hands", dur: 6000 }
  ];

  window.buildA3DWorldProps = function (THREE, scene, worldId) {
    const group = new THREE.Group();
    const darkWood = new THREE.MeshStandardMaterial({ color: "#3b2314", roughness: 0.5 });
    const asphalt = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.85 });
    const goldGlow = new THREE.MeshBasicMaterial({ color: "#fbbf24" });

    if (worldId === "street") {
      scene.background = new THREE.Color("#0f172a");
      scene.fog = new THREE.FogExp2("#0f172a", 0.055);
      const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.04, 4.5), asphalt);
      road.position.set(0, 0.01, -0.8);
      group.add(road);
      for (let i = -3; i <= 3; i += 1.5) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.25), new THREE.MeshBasicMaterial({ color: "#f8fafc" }));
        stripe.position.set(i, 0.02, -0.6);
        group.add(stripe);
      }
      [-2.2, 2.2].forEach(xPos => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 3.1, 10), new THREE.MeshStandardMaterial({ color: "#334155" }));
        pole.position.set(xPos, 1.55, -1.6);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), goldGlow);
        bulb.position.set(xPos, 3.15, -1.6);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.2, 1.8), new THREE.MeshStandardMaterial({ color: "#1e293b", emissive: "#0ea5e9", emissiveIntensity: 0.15 }));
        bldg.position.set(xPos * 1.35, 2.1, -3.4);
        group.add(pole, bulb, bldg);
      });
    } else if (worldId === "restaurant") {
      scene.background = new THREE.Color("#1a0f14");
      scene.fog = new THREE.FogExp2("#1a0f14", 0.07);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 32), darkWood);
      top.position.set(0, 0.78, 0.58);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.78, 16), darkWood);
      leg.position.set(0, 0.39, 0.58);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), goldGlow);
      flame.position.set(0, 0.92, 0.58);
      group.add(top, leg, flame);
    } else if (worldId === "park") {
      scene.background = new THREE.Color("#0b1f17");
      scene.fog = new THREE.FogExp2("#0b1f17", 0.07);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.52), darkWood);
      bench.position.set(0, 0.46, 0.15);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.08), darkWood);
      back.position.set(0, 0.72, -0.08);
      group.add(bench, back);
    } else if (worldId === "house") {
      scene.background = new THREE.Color("#1c1917");
      scene.fog = new THREE.FogExp2("#1c1917", 0.07);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.72), new THREE.MeshStandardMaterial({ color: "#475569" }));
      sofa.position.set(0, 0.24, 0.1);
      const fire = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.2), new THREE.MeshBasicMaterial({ color: "#f97316" }));
      fire.position.set(0, 0.36, -1.7);
      group.add(sofa, fire);
    } else if (worldId === "beach") {
      scene.background = new THREE.Color("#271722");
      scene.fog = new THREE.FogExp2("#271722", 0.07);
      const fireCore = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 14), new THREE.MeshBasicMaterial({ color: "#fb923c" }));
      fireCore.position.set(0, 0.22, 0.85);
      group.add(fireCore);
    } else {
      scene.background = new THREE.Color("#060d18");
      scene.fog = new THREE.FogExp2("#060d18", 0.07);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 0.05), new THREE.MeshStandardMaterial({ color: "#38bdf8", transparent: true, opacity: 0.25 }));
      rail.position.set(0, 0.45, -1.5);
      group.add(rail);
    }

    scene.add(group);
    return group;
  };
  window.applyA3DChoreography = function ({ myRig, peerRig, activeAction, now, t, mode, myVoiceLevel, peerVoiceLevel }) {
    const act = activeAction && now < activeAction.until ? activeAction.type : null;

    function poseOne(rig, isMe, voiceLvl) {
      if (!rig || !rig.root) return;
      const b = rig.bones || {};
      const side = isMe ? -1 : 1;

      if (rig.mouth) rig.mouth.scale.set(1 + voiceLvl * 0.4, 1 + voiceLvl * 3.2, 1);

      if (mode === "customize") {
        rig.root.position.set(0, 0, 0.25);
        rig.root.rotation.y += 0.008;
        return;
      }

      if (b.LeftArm) b.LeftArm.rotation.set(0, 0, -0.1);
      if (b.RightArm) b.RightArm.rotation.set(0, 0, 0.1);
      if (b.Head) b.Head.rotation.set(0, 0, 0);

      if (act === "hold_hands") {
        rig.root.position.set(side * 0.34, Math.sin(t) * 0.015, 0.3);
        rig.root.rotation.y = isMe ? 0.55 : -0.55;
        if (isMe && b.RightArm) b.RightArm.rotation.set(-0.35, 0, 0.65);
        if (!isMe && b.LeftArm) b.LeftArm.rotation.set(-0.35, 0, -0.65);
      } else if (act === "walk") {
        const stride = Math.sin(t * 3.4) * 0.28;
        rig.root.position.set(side * 0.45, Math.abs(Math.sin(t * 3.4)) * 0.05, 0.25 + stride * 0.45);
        rig.root.rotation.y = 0.12 * -side;
        if (b.LeftArm) b.LeftArm.rotation.x = stride;
        if (b.RightArm) b.RightArm.rotation.x = -stride;
      } else if (act === "dance_together") {
        const sway = Math.sin(t * 2.6) * 0.24;
        rig.root.position.set(side * 0.46 + sway, Math.abs(Math.sin(t * 2.6)) * 0.08, 0.28);
        rig.root.rotation.y = (isMe ? 0.35 : -0.35) + Math.sin(t * 1.3) * 0.25;
        if (b.LeftArm) b.LeftArm.rotation.z = -1.1 + Math.cos(t * 2.6) * 0.4;
        if (b.RightArm) b.RightArm.rotation.z = 1.1 + Math.sin(t * 2.6) * 0.4;
      } else if (act === "hug") {
        rig.root.position.set(side * 0.2, 0, 0.35);
        rig.root.rotation.y = isMe ? 0.95 : -0.95;
        if (b.LeftArm) b.LeftArm.rotation.set(-0.8, 0, -0.5);
        if (b.RightArm) b.RightArm.rotation.set(-0.8, 0, 0.5);
      } else if (act === "eat" || act === "drink") {
        rig.root.position.set(side * 0.5, 0, 0.35);
        rig.root.rotation.y = isMe ? 0.42 : -0.42;
        if (b.RightArm) b.RightArm.rotation.set(-1.1 + Math.sin(t * 3.5) * 0.25, 0, 0.45);
      } else if (act === "sit_chill") {
        rig.root.position.set(side * 0.48, -0.28, 0.18);
        rig.root.rotation.y = isMe ? 0.2 : -0.2;
      } else if (act === "high_five") {
        rig.root.position.set(side * 0.42, Math.abs(Math.sin(t * 3)) * 0.06, 0.32);
        rig.root.rotation.y = isMe ? 0.48 : -0.48;
        if (isMe && b.RightArm) b.RightArm.rotation.z = 2.4;
        if (!isMe && b.LeftArm) b.LeftArm.rotation.z = -2.4;
      } else if (act === "selfie") {
        rig.root.position.set(side * 0.36, 0, 0.42);
        rig.root.rotation.y = isMe ? 0.15 : -0.15;
        if (isMe && b.RightArm) b.RightArm.rotation.set(-1.2, 0, 0.3);
      } else if (act === "stargaze") {
        rig.root.position.set(side * 0.44, 0, 0.25);
        if (b.Head) b.Head.rotation.x = -0.45;
      } else if (act === "jump_joy") {
        rig.root.position.set(side * 0.52, Math.abs(Math.sin(t * 5)) * 0.22, 0.25);
        if (b.LeftArm) b.LeftArm.rotation.z = -2.4;
        if (b.RightArm) b.RightArm.rotation.z = 2.4;
      } else if (act === "heart_pose") {
        rig.root.position.set(side * 0.42, 0, 0.32);
        if (isMe && b.RightArm) b.RightArm.rotation.z = 2.1;
        if (!isMe && b.LeftArm) b.LeftArm.rotation.z = -2.1;
      } else {
        rig.root.position.set(side * 0.56, Math.sin(t) * 0.015, 0.22);
        rig.root.rotation.y = isMe ? 0.26 : -0.26;
        if (act === "wave" && isMe && b.RightArm) b.RightArm.rotation.z = Math.sin(t * 5) * 0.7 + 2.3;
        if (act === "laugh" && b.Head) b.Head.rotation.x = Math.sin(t * 7) * 0.22;
        if (act === "applaud") {
          if (b.LeftArm) b.LeftArm.rotation.set(-0.7, 0, -0.4 + Math.sin(t * 9) * 0.18);
          if (b.RightArm) b.RightArm.rotation.set(-0.7, 0, 0.4 - Math.sin(t * 9) * 0.18);
        }
        if (act === "bow" && b.Head) b.Head.rotation.x = 0.45;
      }
    }

    poseOne(myRig, true, myVoiceLevel);
    poseOne(peerRig, false, peerVoiceLevel);
  };
})();
