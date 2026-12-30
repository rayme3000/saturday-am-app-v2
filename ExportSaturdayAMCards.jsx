// ExportSaturdayAMCards.jsx
// Includes LIVE CANVAS SOLO PREVIEW so you can see unnamed layers ("Layer 22", "Layer 11", etc.)
// before clicking Export! Strips all Text & Logos and exports full-canvas sRGB PNGs:
//   1) <CardName>__bg.png
//   2) <CardName>__char.png
//   3) <CardName>__fg.png (only if foreground FX layers exist above Character)

function runCleanThreePlaneCardExport() {
  if (!app.documents.length) {
    alert("Please open your Saturday AM Trading Card PSD file first!");
    return;
  }

  var origDialogs = app.displayDialogs;
  app.displayDialogs = DialogModes.NO;

  var sourceDoc = app.activeDocument;
  var outRoot = Folder.selectDialog("Select output folder for your split 3D Card PNGs:");
  if (!outRoot) {
    app.displayDialogs = origDialogs;
    return;
  }

  var WRAPPER_FOLDER_REGEX = /^(yes|no|approved|final|cards|all|all\s*cards|group\s*\d+)$/i;
  var SKIP_FOLDER_REGEX = /^(am|pm|logos?|stamps?|guides?|bleed|template|turn\s*off.*|rectangle\s*1.*)$/i;
  var LOGO_OR_GUIDE_LAYER_REGEX = /(turn\s*off|rectangle\s*1|guide|bleed|template|saturday\s*am|saturday\s*pm|saturdayam|\blogo\b)/i;

  function cleanFileName(str) {
    return String(str || "Card")
      .replace(/^\s+|\s+$/g, "")
      .replace(/[^a-zA-Z0-9 _&-]+/g, "")
      .replace(/\s+/g, "_");
  }

  function isAdjustmentLayer(lyr) {
    if (!lyr || lyr.typename === "LayerSet") return false;
    var k;
    try {
      k = lyr.kind;
    } catch (e) {
      return false;
    }
    return (
      k !== LayerKind.NORMAL &&
      k !== LayerKind.SMARTOBJECT &&
      k !== LayerKind.TEXT
    );
  }

  function isTextLayer(lyr) {
    if (!lyr || lyr.typename === "LayerSet") return false;
    try {
      return lyr.kind === LayerKind.TEXT;
    } catch (e) {
      return false;
    }
  }

  function exportDocAsFullCanvasPng(tempDoc, targetFile, transparent) {
    app.activeDocument = tempDoc;
    try {
      if (!transparent) {
        tempDoc.flatten();
      }
      if (tempDoc.mode !== DocumentMode.RGB) {
        tempDoc.changeMode(ChangeMode.RGB);
      }
      tempDoc.convertProfile("sRGB IEC61966-2.1", Intent.RELATIVECOLORIMETRIC, true, false);
    } catch (e) {}

    var opts = new ExportOptionsSaveForWeb();
    opts.format = SaveDocumentType.PNG;
    opts.PNG8 = false;
    opts.transparency = transparent;
    opts.includeProfile = true;
    tempDoc.exportDocument(targetFile, ExportType.SAVEFORWEB, opts);
  }

  // Scan ALL character card folders (catches both top-level folders AND nested folders like eli rex / isac!)
  var cardPaths = [];

  function collectCardPaths(container, pathArr) {
    for (var i = 0; i < container.layers.length; i++) {
      var lyr = container.layers[i];
      var nm = String(lyr.name || "").replace(/^\s+|\s+$/g, "");
      if (SKIP_FOLDER_REGEX.test(nm)) continue;

      if (lyr.typename === "LayerSet") {
        var nextPath = pathArr.concat([i]);
        // Check if this folder is pure container of sub-card folders (0 pixel art layers directly inside)
        var childFolders = 0;
        var childPixelLayers = 0;
        for (var j = 0; j < lyr.layers.length; j++) {
          if (lyr.layers[j].typename === "LayerSet") {
            if (!SKIP_FOLDER_REGEX.test(lyr.layers[j].name)) childFolders++;
          } else if (!isTextLayer(lyr.layers[j]) && !isAdjustmentLayer(lyr.layers[j])) {
            childPixelLayers++;
          }
        }

        if (WRAPPER_FOLDER_REGEX.test(nm) || (childFolders >= 1 && childPixelLayers === 0)) {
          collectCardPaths(lyr, nextPath);
        } else {
          cardPaths.push({ name: nm, indexPath: nextPath });
        }
      }
    }
  }

  collectCardPaths(sourceDoc, []);

  if (cardPaths.length === 0) {
    app.displayDialogs = origDialogs;
    alert("No character card folders found in this PSD!");
    return;
  }

  function getByPath(rootDoc, idxPath) {
    var curr = rootDoc;
    for (var i = 0; i < idxPath.length; i++) {
      curr = curr.layers[idxPath[i]];
    }
    return curr;
  }

  function hideAllTextAndLogosRecursively(container) {
    for (var i = 0; i < container.layers.length; i++) {
      var l = container.layers[i];
      var nm = String(l.name || "");
      if (l.typename === "LayerSet") {
        if (SKIP_FOLDER_REGEX.test(nm) || LOGO_OR_GUIDE_LAYER_REGEX.test(nm)) {
          l.visible = false;
        } else {
          hideAllTextAndLogosRecursively(l);
        }
      } else {
        if (isTextLayer(l) || LOGO_OR_GUIDE_LAYER_REGEX.test(nm)) {
          l.visible = false;
        }
      }
    }
  }

  var masterWorkDoc = sourceDoc.duplicate("SAM_Batch_Working_Copy", false);
  app.activeDocument = masterWorkDoc;

  for (var r = 0; r < masterWorkDoc.layers.length; r++) {
    var rl = masterWorkDoc.layers[r];
    if (rl.typename !== "LayerSet") {
      rl.visible = false;
    } else if (SKIP_FOLDER_REGEX.test(String(rl.name || "").replace(/^\s+|\s+$/g, ""))) {
      rl.visible = false;
    }
  }

  for (var initIdx = 0; initIdx < cardPaths.length; initIdx++) {
    try {
      getByPath(masterWorkDoc, cardPaths[initIdx].indexPath).visible = false;
    } catch (e) {}
  }

  var exportedCount = 0;
  var skippedOrErrors = [];

  for (var c = 0; c < cardPaths.length; c++) {
    app.activeDocument = masterWorkDoc;
    var cardInfo = cardPaths[c];
    var activeGroup = null;

    try {
      activeGroup = getByPath(masterWorkDoc, cardInfo.indexPath);
    } catch (pathErr) {
      skippedOrErrors.push(cardInfo.name + " (path error)");
      continue;
    }

    if (!activeGroup || !activeGroup.layers || activeGroup.layers.length === 0) {
      continue;
    }

    var p = activeGroup.parent;
    while (p && p !== masterWorkDoc) {
      p.visible = true;
      p = p.parent;
    }
    activeGroup.visible = true;

    hideAllTextAndLogosRecursively(activeGroup);

    // Record baseline visibility of all children inside activeGroup
    var baseChildVis = [];
    for (var bv = 0; bv < activeGroup.layers.length; bv++) {
      baseChildVis.push(activeGroup.layers[bv].visible);
    }

    var candidateIndices = [];
    var candidateLabels = [];
    var defaultCharChoice = -1;
    var cardFolderClean = cardInfo.name.toLowerCase().replace(/[^a-z0-9]/g, "");

    for (var k = 0; k < activeGroup.layers.length; k++) {
      var ch = activeGroup.layers[k];
      if (!ch.visible) continue;
      if (isAdjustmentLayer(ch)) continue;

      candidateIndices.push(k);
      // Include blend mode & dimensions hint so it's super obvious what each unnamed layer is!
      var modeHint = "";
      try {
        if (ch.blendMode && ch.blendMode !== BlendMode.NORMAL && ch.blendMode !== BlendMode.PASSTHROUGH) {
          modeHint = "  [" + String(ch.blendMode).replace("BlendMode.", "") + "]";
        }
      } catch (e) {}
      var tag = ch.typename === "LayerSet" ? "[FOLDER] " : "";
      candidateLabels.push(candidateIndices.length + ". " + tag + ch.name + modeHint);

      var lNameClean = String(ch.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (
        defaultCharChoice === -1 &&
        !/effect|fx|spark|particle|pngwing|kisspng|bg|background|text|title/i.test(ch.name)
      ) {
        if (
          (cardFolderClean.length >= 2 && lNameClean.indexOf(cardFolderClean) !== -1) ||
          /char|cutout/i.test(ch.name)
        ) {
          defaultCharChoice = candidateIndices.length - 1;
        }
      }
    }

    if (candidateIndices.length === 0) {
      activeGroup.visible = false;
      continue;
    }

    if (defaultCharChoice === -1) {
      for (var d = 0; d < candidateIndices.length; d++) {
        var nmCheck = activeGroup.layers[candidateIndices[d]].name;
        if (!/effect|fx|spark|particle|pngwing|kisspng|bg|background/i.test(nmCheck)) {
          defaultCharChoice = d;
          break;
        }
      }
      if (defaultCharChoice === -1) defaultCharChoice = 0;
    }

    try {
      app.refresh();
    } catch (e) {}

    // Position dialog to the TOP-LEFT so the Photoshop card canvas stays clearly visible on the right!
    var dlg = new Window(
      "dialog",
      "Card " + (c + 1) + " of " + cardPaths.length + ":  " + cardInfo.name
    );
    dlg.frameLocation = [40, 80];
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];

    var help = dlg.add(
      "statictext",
      undefined,
      "1. Click the CHARACTER CUTOUT layer (Ctrl/Shift-click if multiple).\n" +
      "   * Not sure what 'Layer 22' is? Check 'Live Solo Preview' below & click layers to inspect!\n" +
      "   * Above Character -> __fg.png  |  Selected -> __char.png  |  Below -> __bg.png",
      { multiline: true }
    );
    help.preferredSize.width = 390;

    var previewRow = dlg.add("group");
    var soloChk = previewRow.add("checkbox", undefined, "Live Solo Preview on Canvas (Click any layer below to inspect it!)");
    soloChk.value = false;

    var charList = dlg.add("listbox", [0, 0, 390, 170], candidateLabels, { multiselect: true });
    charList.selection = [defaultCharChoice];

    dlg.add("statictext", undefined, "2. Optional - Click any unwanted rasterized logo/text layer to HIDE it:");
    var hideList = dlg.add("listbox", [0, 0, 390, 85], candidateLabels, { multiselect: true });

    // Helper that updates the live Photoshop canvas behind the dialog whenever you click a layer!
    function updateLiveCanvasPreview() {
      var hiddenSet = {};
      if (hideList.selection) {
        for (var h = 0; h < hideList.selection.length; h++) {
          hiddenSet[candidateIndices[hideList.selection[h].index]] = true;
        }
      }

      if (soloChk.value && charList.selection && charList.selection.length > 0) {
        var soloSet = {};
        for (var s = 0; s < charList.selection.length; s++) {
          soloSet[candidateIndices[charList.selection[s].index]] = true;
        }
        for (var i = 0; i < activeGroup.layers.length; i++) {
          activeGroup.layers[i].visible = Boolean(soloSet[i] && !hiddenSet[i]);
        }
      } else {
        for (var j = 0; j < activeGroup.layers.length; j++) {
          activeGroup.layers[j].visible = Boolean(baseChildVis[j] && !hiddenSet[j]);
        }
      }
      try {
        app.refresh();
      } catch (e) {}
    }

    soloChk.onClick = updateLiveCanvasPreview;
    charList.onChange = function () {
      if (soloChk.value) updateLiveCanvasPreview();
    };
    hideList.onChange = updateLiveCanvasPreview;

    var metaRow = dlg.add("group");
    metaRow.add("statictext", undefined, "Card Name:");
    var nameBox = metaRow.add("edittext", undefined, cleanFileName(cardInfo.name));
    nameBox.characters = 18;
    var ultraBox = metaRow.add("checkbox", undefined, "Ultra-Rare Only");
    ultraBox.value = /chase|ultra/i.test(cardInfo.name);

    var noFgChk = dlg.add("checkbox", undefined, "Ignore layers above Character (Export 2-Plane BG + Character ONLY)");
    noFgChk.value = false;

    var btns = dlg.add("group");
    btns.alignment = "right";
    var btnStop = btns.add("button", undefined, "Stop Batch");
    var btnSkip = btns.add("button", undefined, "Skip Card");
    var btnOk = btns.add("button", undefined, "Export & Next Card ->", { name: "ok" });

    var act = "export";
    btnStop.onClick = function () { act = "stop"; dlg.close(); };
    btnSkip.onClick = function () { act = "skip"; dlg.close(); };
    btnOk.onClick = function () { act = "export"; dlg.close(); };

    dlg.show();

    // Always restore baseline visibility (minus any user-hidden layers) before exporting!
    for (var resIdx = 0; resIdx < activeGroup.layers.length; resIdx++) {
      activeGroup.layers[resIdx].visible = baseChildVis[resIdx];
    }

    if (act === "stop") {
      activeGroup.visible = false;
      break;
    }
    if (act === "skip" || !charList.selection || charList.selection.length === 0) {
      activeGroup.visible = false;
      continue;
    }

    try {
      if (hideList.selection) {
        for (var hs = 0; hs < hideList.selection.length; hs++) {
          var hideActualIdx = candidateIndices[hideList.selection[hs].index];
          activeGroup.layers[hideActualIdx].visible = false;
        }
      }

      var snapVis = [];
      for (var sv = 0; sv < activeGroup.layers.length; sv++) {
        snapVis.push(activeGroup.layers[sv].visible);
      }

      var selectedCharMap = {};
      var minCharIdx = 99999;
      var maxCharIdx = -1;

      for (var s = 0; s < charList.selection.length; s++) {
        var actualCharIdx = candidateIndices[charList.selection[s].index];
        selectedCharMap[actualCharIdx] = true;
        if (actualCharIdx < minCharIdx) minCharIdx = actualCharIdx;
        if (actualCharIdx > maxCharIdx) maxCharIdx = actualCharIdx;
      }

      var prefix = cleanFileName(nameBox.text || cardInfo.name);
      if (ultraBox.value && !/__ULTRA$/i.test(prefix)) {
        prefix = prefix + "__ULTRA";
      }

      var hasFg = false;
      if (!noFgChk.value) {
        for (var fCheck = 0; fCheck < minCharIdx; fCheck++) {
          var topCand = activeGroup.layers[fCheck];
          if (snapVis[fCheck] && !selectedCharMap[fCheck] && !isAdjustmentLayer(topCand)) {
            hasFg = true;
            break;
          }
        }
      }

      // 1) BACKGROUND (__bg.png)
      for (var b = 0; b < activeGroup.layers.length; b++) {
        if (!snapVis[b] || selectedCharMap[b]) {
          activeGroup.layers[b].visible = false;
        } else if (b < minCharIdx && !isAdjustmentLayer(activeGroup.layers[b])) {
          activeGroup.layers[b].visible = false;
        } else {
          activeGroup.layers[b].visible = true;
        }
      }
      var bgTemp = masterWorkDoc.duplicate("SAM_BG_TMP", false);
      exportDocAsFullCanvasPng(bgTemp, new File(outRoot.fsName + "/" + prefix + "__bg.png"), false);
      bgTemp.close(SaveOptions.DONOTSAVECHANGES);
      app.activeDocument = masterWorkDoc;

      // 2) CHARACTER CUTOUT (__char.png)
      for (var chIdx = 0; chIdx < activeGroup.layers.length; chIdx++) {
        activeGroup.layers[chIdx].visible = Boolean(selectedCharMap[chIdx] && snapVis[chIdx]);
      }
      var charTemp = masterWorkDoc.duplicate("SAM_CHAR_TMP", false);
      exportDocAsFullCanvasPng(charTemp, new File(outRoot.fsName + "/" + prefix + "__char.png"), true);
      charTemp.close(SaveOptions.DONOTSAVECHANGES);
      app.activeDocument = masterWorkDoc;

      // 3) FOREGROUND FX (__fg.png)
      if (hasFg) {
        for (var fgIdx = 0; fgIdx < activeGroup.layers.length; fgIdx++) {
          var keepFg =
            fgIdx < minCharIdx &&
            snapVis[fgIdx] &&
            !selectedCharMap[fgIdx] &&
            !isAdjustmentLayer(activeGroup.layers[fgIdx]);
          activeGroup.layers[fgIdx].visible = keepFg;
        }
        var fgTemp = masterWorkDoc.duplicate("SAM_FG_TMP", false);
        exportDocAsFullCanvasPng(fgTemp, new File(outRoot.fsName + "/" + prefix + "__fg.png"), true);
        fgTemp.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = masterWorkDoc;
      }

      exportedCount++;
    } catch (cardErr) {
      skippedOrErrors.push(cardInfo.name + " (" + cardErr.message + ")");
    }

    app.activeDocument = masterWorkDoc;
    activeGroup.visible = false;
  }

  try {
    masterWorkDoc.close(SaveOptions.DONOTSAVECHANGES);
  } catch (e) {}
  app.activeDocument = sourceDoc;
  app.displayDialogs = origDialogs;

  var msg = "Done! Exported " + exportedCount + " of " + cardPaths.length + " cards into:\n" + outRoot.fsName;
  if (skippedOrErrors.length > 0) {
    msg += "\n\nNotes:\n" + skippedOrErrors.join("\n");
  }
  alert(msg);
}

runCleanThreePlaneCardExport();