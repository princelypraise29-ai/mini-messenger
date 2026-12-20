(() => {
  window.A3D_WORLDS = {
    restaurant: { id: "restaurant", icon: "🍽️", name: "Candlelight Restaurant" },
    park: { id: "park", icon: "🌳", name: "Lakeside Park" },
    house: { id: "house", icon: "🏠", name: "Cozy Living Room" },
    studio: { id: "studio", icon: "🏢", name: "Glass Tech Studio" },
    beach: { id: "beach", icon: "🏖️", name: "Sunset Bonfire" },
    rooftop: { id: "rooftop", icon: "🌃", name: "Penthouse Rooftop" }
  };

  window.A3D_ACTIVITIES = [
    { id: "hold_hands", cat: "bond", icon: "🤝", label: "Hold Hands", dur: 12000 },
    { id: "hug", cat: "bond", icon: "🤗", label: "Warm Hug", dur: 4500 },
    { id: "toast", cat: "bond", icon: "🥂", label: "Clink Glasses", dur: 4500 },
    { id: "hearts", cat: "bond", icon: "💖", label: "Heart Shower", dur: 5000 },
    { id: "dance_together", cat: "fun", icon: "💃", label: "Dance Together", dur: 12000 },
    { id: "high_five", cat: "fun", icon: "🙌", label: "High-Five", dur: 3200 },
    { id: "walk", cat: "fun", icon: "🚶", label: "Walk Together", dur: 10000 },
    { id: "sit_chill", cat: "fun", icon: "🛋️", label: "Sit & Chill", dur: 15000 },
    { id: "wave", cat: "emote", icon: "👋", label: "Wave", dur: 3000 },
    { id: "laugh", cat: "emote", icon: "😂", label: "Laugh", dur: 3200 },
    { id: "applaud", cat: "emote", icon: "👏", label: "Applaud", dur: 3500 },
    { id: "bow", cat: "emote", icon: "🙇", label: "Bow", dur: 3000 },
    { id: "celebrate", cat: "emote", icon: "🎉", label: "Celebrate", dur: 4000 }
  ];

  // Build Detailed 3D Environment Props per Destination
  window.buildA3DWorldProps = function (THREE, scene, worldId) {
    const group = new THREE.Group();
    const darkWood = new THREE.MeshStandardMaterial({ color: "#3b2314", roughness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", transparent: true, opacity: 0.25, roughness: 0.1 });
    const goldGlow = new THREE.MeshBasicMaterial({ color: "#fbbf24" });

    if (worldId === "restaurant") {
      scene.background = new THREE.Color("#1a0f14");
      scene.fog = new THREE.FogExp2("#1a0f14", 0.08);
      // Round Dining Table + Glowing Candle + 2 Chairs
      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 32), darkWood);
      tableTop.position.set(0, 0.78, 0.55);
      const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.78, 16), darkWood);
      tableLeg.position.set(0, 0.39, 0.55);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), new THREE.MeshStandardMaterial({ color: "#fffbeb" }));
      candle.position.set(0, 0.88, 0.55);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), goldGlow);
      flame.position.set(0, 0.97, 0.55);
      group.add(tableTop, tableLeg, candle, flame);
    } else if (worldId === "park") {
      scene.background = new THREE.Color("#0b1f17");
      scene.fog = new THREE.FogExp2("#0b1f17", 0.075);
      // Park Bench + Glowing Lantern Post + Trees
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.48), darkWood);
      seat.position.set(0, 0.48, 0.12);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 0.07), darkWood);
      back.position.set(0, 0.74, -0.1);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.6, 12), new THREE.MeshStandardMaterial({ color: "#1e293b" }));
      post.position.set(-1.55, 1.3, -0.5);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), goldGlow);
      lamp.position.set(-1.55, 2.62, -0.5);
      group.add(seat, back, post, lamp);
    } else if (worldId === "house") {
      scene.background = new THREE.Color("#1c1917");
      scene.fog = new THREE.FogExp2("#1c1917", 0.07);
      // Cozy Sofa + Coffee Table + Warm Fireplace Glow
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.72), new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.7 }));
      sofaBase.position.set(0, 0.24, 0.05);
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.16), new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.7 }));
      sofaBack.position.set(0, 0.65, -0.24);
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: "#292524" }));
      hearth.position.set(0, 0.45, -1.6);
      const fire = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.22), new THREE.MeshBasicMaterial({ color: "#f97316" }));
      fire.position.set(0, 0.34, -1.58);
      group.add(sofaBase, sofaBack, hearth, fire);
    } else if (worldId === "beach") {
      scene.background = new THREE.Color("#271722");
      scene.fog = new THREE.FogExp2("#271722", 0.07);
      // Sunset Bonfire Logs + Glowing Fire Core
      for (let i = 0; i < 5; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 10), darkWood);
        log.position.set(0, 0.08, 0.85);
        log.rotation.z = Math.PI / 2.4;
        log.rotation.y = (i * Math.PI) / 2.5;
        group.add(log);
      }
      const fireCore = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 14), new THREE.MeshBasicMaterial({ color: "#fb923c" }));
      fireCore.position.set(0, 0.25, 0.85);
      group.add(fireCore);
    } else if (worldId === "rooftop") {
      scene.background = new THREE.Color("#060d18");
      scene.fog = new THREE.FogExp2("#060d18", 0.075);
      // Glass Balcony Rail + Skyline Towers
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 0.05), glassMat);
      rail.position.set(0, 0.45, -1.4);
      for (let i = -3; i <= 3; i++) {
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 1.5 + Math.abs(i % 2) * 1.4, 0.55),
          new THREE.MeshStandardMaterial({ color: "#0f172a", emissive: "#1e3a8a", emissiveIntensity: 0.35 })
        );
        bldg.position.set(i * 0.95, 0.5, -2.8 - Math.abs(i) * 0.2);
        group.add(bldg);
      }
      group.add(rail);
    } else {
      // Glass Tech Studio
      scene.background = new THREE.Color("#16212e");
      scene.fog = new THREE.FogExp2("#16212e", 0.075);
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.7), glassMat);
      p1.position.set(-1.6, 1.65, -0.85);
      p1.rotation.y = 0.35;
      const p2 = p1.clone();
      p2.position.x = 1.6;
      p2.rotation.y = -0.35;
      group.add(p1, p2);
    }

    scene.add(group);
    return group;
  };
  // Apply Paired & Expressive Animations to Both Avatars Every Frame
  window.applyA3DChoreography = function ({ myRig, peerRig, activeAction, now, t, mode, myVoiceLevel, peerVoiceLevel }) {
    const blink = Math.sin(t * 0.9) > 0.985 ? 1.0 : 0.15;
    const act = activeAction && now < activeAction.until ? activeAction.type : null;

    if (myRig) {
      myRig.leftEye.lid.scale.y = blink;
      myRig.rightEye.lid.scale.y = blink;
      myRig.mouth.scale.set(1 + myVoiceLevel * 0.4, 1 + myVoiceLevel * 2.8, 1);
      myRig.rightArmPivot.rotation.set(0, 0, 0.08);
      myRig.leftArmPivot.rotation.set(0, 0, -0.08);
      myRig.headGroup.rotation.set(0, 0, 0);

      if (mode === "customize") {
        myRig.root.position.set(0, Math.sin(t) * 0.02, 0.4);
        myRig.root.rotation.y += 0.008;
      } else if (act === "hold_hands") {
        myRig.root.position.set(-0.38, Math.sin(t) * 0.02, 0.35);
        myRig.root.rotation.y = 0.55;
        myRig.rightArmPivot.rotation.set(-0.25, 0, 0.68);
        myRig.headGroup.rotation.y = 0.2;
      } else if (act === "hug") {
        myRig.root.position.set(-0.24, Math.sin(t * 1.5) * 0.02, 0.38);
        myRig.root.rotation.y = 0.85;
        myRig.rightArmPivot.rotation.set(-0.6, 0, 0.95);
        myRig.leftArmPivot.rotation.set(-0.6, 0, -0.45);
      } else if (act === "toast") {
        myRig.root.position.set(-0.55, Math.sin(t) * 0.02, 0.3);
        myRig.root.rotation.y = 0.42;
        myRig.rightArmPivot.rotation.set(-0.9, 0, 0.55 + Math.sin(t * 3) * 0.12);
      } else if (act === "dance_together") {
        const sway = Math.sin(t * 2.6) * 0.24;
        myRig.root.position.set(-0.52 + sway, Math.abs(Math.sin(t * 2.6)) * 0.09, 0.3);
        myRig.root.rotation.y = 0.35 + Math.sin(t * 1.3) * 0.3;
        myRig.leftArmPivot.rotation.z = -1.2 + Math.cos(t * 2.6) * 0.45;
        myRig.rightArmPivot.rotation.z = 0.9;
      } else if (act === "high_five") {
        myRig.root.position.set(-0.44, Math.abs(Math.sin(t * 3)) * 0.06, 0.35);
        myRig.root.rotation.y = 0.48;
        myRig.rightArmPivot.rotation.set(-0.3, 0, 2.35 + Math.sin(t * 5) * 0.2);
      } else if (act === "walk") {
        const stride = Math.sin(t * 3.2) * 0.25;
        myRig.root.position.set(-0.58, Math.abs(Math.sin(t * 3.2)) * 0.05, 0.25 + stride * 0.4);
        myRig.root.rotation.y = 0.15;
        myRig.leftArmPivot.rotation.x = stride;
        myRig.rightArmPivot.rotation.x = -stride;
      } else if (act === "sit_chill") {
        myRig.root.position.set(-0.58, -0.26, 0.15);
        myRig.root.rotation.y = 0.22;
      } else {
        myRig.root.position.set(-0.68, Math.sin(t) * 0.02, 0.25);
        myRig.root.rotation.y = 0.28;
        if (act === "wave") myRig.rightArmPivot.rotation.z = Math.sin(t * 5) * 0.75 + 2.35;
        if (act === "laugh") myRig.headGroup.rotation.x = Math.sin(t * 7) * 0.24;
        if (act === "applaud") {
          myRig.leftArmPivot.rotation.set(-0.7, 0, -0.45 + Math.sin(t * 9) * 0.18);
          myRig.rightArmPivot.rotation.set(-0.7, 0, 0.45 - Math.sin(t * 9) * 0.18);
        }
        if (act === "bow") myRig.headGroup.rotation.x = 0.45;
        if (act === "celebrate") {
          myRig.leftArmPivot.rotation.z = -2.5 + Math.sin(t * 6) * 0.2;
          myRig.rightArmPivot.rotation.z = 2.5 - Math.sin(t * 6) * 0.2;
        }
      }
    }

    if (peerRig) {
      peerRig.leftEye.lid.scale.y = blink;
      peerRig.rightEye.lid.scale.y = blink;
      peerRig.mouth.scale.set(1 + peerVoiceLevel * 0.4, 1 + peerVoiceLevel * 2.8, 1);
      peerRig.leftArmPivot.rotation.set(0, 0, -0.08);
      peerRig.rightArmPivot.rotation.set(0, 0, 0.08);
      peerRig.headGroup.rotation.set(0, 0, 0);

      if (act === "hold_hands") {
        peerRig.root.position.set(0.38, Math.sin(t) * 0.02, 0.35);
        peerRig.root.rotation.y = -0.55;
        peerRig.leftArmPivot.rotation.set(-0.25, 0, -0.68);
        peerRig.headGroup.rotation.y = -0.2;
      } else if (act === "hug") {
        peerRig.root.position.set(0.24, Math.sin(t * 1.5) * 0.02, 0.38);
        peerRig.root.rotation.y = -0.85;
        peerRig.leftArmPivot.rotation.set(-0.6, 0, -0.95);
        peerRig.rightArmPivot.rotation.set(-0.6, 0, 0.45);
      } else if (act === "toast") {
        peerRig.root.position.set(0.55, Math.sin(t) * 0.02, 0.3);
        peerRig.root.rotation.y = -0.42;
        peerRig.leftArmPivot.rotation.set(-0.9, 0, -0.55 - Math.sin(t * 3) * 0.12);
      } else if (act === "dance_together") {
        const sway = Math.sin(t * 2.6) * 0.24;
        peerRig.root.position.set(0.52 + sway, Math.abs(Math.sin(t * 2.6)) * 0.09, 0.3);
        peerRig.root.rotation.y = -0.35 + Math.sin(t * 1.3) * 0.3;
        peerRig.rightArmPivot.rotation.z = 1.2 + Math.cos(t * 2.6) * 0.45;
        peerRig.leftArmPivot.rotation.z = -0.9;
      } else if (act === "high_five") {
        peerRig.root.position.set(0.44, Math.abs(Math.sin(t * 3)) * 0.06, 0.35);
        peerRig.root.rotation.y = -0.48;
        peerRig.leftArmPivot.rotation.set(-0.3, 0, -2.35 - Math.sin(t * 5) * 0.2);
      } else if (act === "walk") {
        const stride = Math.sin(t * 3.2) * 0.25;
        peerRig.root.position.set(0.58, Math.abs(Math.sin(t * 3.2)) * 0.05, 0.25 + stride * 0.4);
        peerRig.root.rotation.y = -0.15;
        peerRig.leftArmPivot.rotation.x = stride;
        peerRig.rightArmPivot.rotation.x = -stride;
      } else if (act === "sit_chill") {
        peerRig.root.position.set(0.58, -0.26, 0.15);
        peerRig.root.rotation.y = -0.22;
      } else {
        peerRig.root.position.set(0.68, Math.sin(t + 1.4) * 0.02, 0.25);
        peerRig.root.rotation.y = -0.28;
      }
    }
  };
})();
