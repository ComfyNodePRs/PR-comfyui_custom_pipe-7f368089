import { app } from "../../scripts/app.js";

const PACK_CLASS = "DynamicPipePack";
const UNPACK_CLASS = "DynamicPipeUnpack";

const ANY_TYPE = "*";
const MAX_SLOTS = 64;
const DEFAULT_SLOTS = 8;

function clampSlotCount(value) {
    const parsedValue = parseInt(value ?? DEFAULT_SLOTS);

    if (Number.isNaN(parsedValue)) {
        return DEFAULT_SLOTS;
    }

    return Math.max(1, Math.min(MAX_SLOTS, parsedValue));
}

function getSlotCountWidget(node) {
    return node.widgets?.find((widget) => widget.name === "slot_count");
}

function getSlotCount(node) {
    const widget = getSlotCountWidget(node);
    return clampSlotCount(widget?.value);
}

function findInputSlotByName(node, name) {
    if (!node.inputs) {
        return -1;
    }

    return node.inputs.findIndex((input) => input.name === name);
}

function findOutputSlotByName(node, name) {
    if (!node.outputs) {
        return -1;
    }

    return node.outputs.findIndex((output) => output.name === name);
}

function resizeNode(node) {
    try {
        const size = node.computeSize();
        node.setSize(size);
    } catch (error) {
        // Non-fatal. Some ComfyUI builds may behave differently here.
    }

    try {
        node.setDirtyCanvas(true, true);
    } catch (error) {
        app.graph?.setDirtyCanvas(true, true);
    }
}

function refreshPackSlots(node) {
    const slotCount = getSlotCount(node);

    if (node.inputs) {
        for (let index = node.inputs.length - 1; index >= 0; index--) {
            const input = node.inputs[index];
            const match = input.name?.match(/^input_(\d+)$/);

            if (!match) {
                continue;
            }

            const slotNumber = parseInt(match[1]);

            if (
                slotNumber < 1 ||
                slotNumber > MAX_SLOTS ||
                slotNumber > slotCount
            ) {
                node.removeInput(index);
            }
        }
    }

    for (let i = 1; i <= slotCount; i++) {
        const inputName = `input_${i}`;

        if (findInputSlotByName(node, inputName) === -1) {
            node.addInput(inputName, ANY_TYPE);
        }
    }

    resizeNode(node);
}

function refreshUnpackSlots(node) {
    const slotCount = getSlotCount(node);

    if (node.outputs) {
        for (let index = node.outputs.length - 1; index >= 0; index--) {
            const output = node.outputs[index];
            const match = output.name?.match(/^output_(\d+)$/);

            if (!match) {
                continue;
            }

            const slotNumber = parseInt(match[1]);

            if (
                slotNumber < 1 ||
                slotNumber > MAX_SLOTS ||
                slotNumber > slotCount
            ) {
                node.removeOutput(index);
            }
        }
    }

    for (let i = 1; i <= slotCount; i++) {
        const outputName = `output_${i}`;

        if (findOutputSlotByName(node, outputName) === -1) {
            node.addOutput(outputName, ANY_TYPE);
        }
    }

    resizeNode(node);
}

function refreshSlots(node) {
    if (node.comfyClass === PACK_CLASS) {
        refreshPackSlots(node);
    }

    if (node.comfyClass === UNPACK_CLASS) {
        refreshUnpackSlots(node);
    }
}

function addRefreshButton(node) {
    const alreadyExists = node.widgets?.some(
        (widget) => widget.name === "Refresh slots"
    );

    if (alreadyExists) {
        return;
    }

    node.addWidget("button", "Refresh slots", null, () => {
        refreshSlots(node);
    });
}

function hookSlotCountWidget(node) {
    const widget = getSlotCountWidget(node);

    if (!widget || widget.__dynamicPipeHooked) {
        return;
    }

    const originalCallback = widget.callback;

    widget.callback = function (value, canvas, nodeRef, pos, event) {
        if (originalCallback) {
            originalCallback.call(this, value, canvas, nodeRef, pos, event);
        }

        refreshSlots(node);
    };

    widget.__dynamicPipeHooked = true;
}

app.registerExtension({
    name: "comfyui.dynamic_pipe",

    async nodeCreated(node) {
        if (
            node.comfyClass !== PACK_CLASS &&
            node.comfyClass !== UNPACK_CLASS
        ) {
            return;
        }

        setTimeout(() => {
            hookSlotCountWidget(node);
            addRefreshButton(node);
            refreshSlots(node);
        }, 50);
    },
});
