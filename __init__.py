class AnyType(str):
    """
    Wildcard type used by many ComfyUI custom nodes.

    This makes the socket accept/connect to almost anything.
    Use carefully: ComfyUI will not protect you from connecting the wrong type.
    """

    def __ne__(self, other):
        return False


ANY = AnyType("*")

PIPE_TYPE = "DYNAMIC_PIPE_BUNDLE"
MAX_SLOTS = 64
DEFAULT_SLOTS = 8


def clamp_slot_count(value):
    try:
        value = int(value)
    except Exception:
        value = DEFAULT_SLOTS

    return max(1, min(MAX_SLOTS, value))


class DynamicPipePack:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "slot_count": (
                    "INT",
                    {
                        "default": DEFAULT_SLOTS,
                        "min": 1,
                        "max": MAX_SLOTS,
                        "step": 1,
                    },
                ),
            },
            "optional": {
                f"input_{i}": (ANY, {}) for i in range(1, MAX_SLOTS + 1)
            },
        }

    RETURN_TYPES = (PIPE_TYPE,)
    RETURN_NAMES = ("pipe",)
    FUNCTION = "pack"
    CATEGORY = "utils/dynamic_pipe"

    def pack(self, slot_count=DEFAULT_SLOTS, **kwargs):
        slot_count = clamp_slot_count(slot_count)

        values = []
        for i in range(1, slot_count + 1):
            values.append(kwargs.get(f"input_{i}", None))

        pipe = {
            "slot_count": slot_count,
            "values": values,
        }

        return (pipe,)


class DynamicPipeUnpack:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "pipe": (PIPE_TYPE, {}),
                "slot_count": (
                    "INT",
                    {
                        "default": DEFAULT_SLOTS,
                        "min": 1,
                        "max": MAX_SLOTS,
                        "step": 1,
                    },
                ),
            },
        }

    RETURN_TYPES = tuple(ANY for _ in range(MAX_SLOTS))
    RETURN_NAMES = tuple(f"output_{i}" for i in range(1, MAX_SLOTS + 1))
    FUNCTION = "unpack"
    CATEGORY = "utils/dynamic_pipe"

    def unpack(self, pipe, slot_count=DEFAULT_SLOTS):
        slot_count = clamp_slot_count(slot_count)

        if isinstance(pipe, dict):
            values = list(pipe.get("values", []))
        else:
            values = list(pipe)

        if len(values) < MAX_SLOTS:
            values += [None] * (MAX_SLOTS - len(values))

        return tuple(values[:MAX_SLOTS])


NODE_CLASS_MAPPINGS = {
    "DynamicPipePack": DynamicPipePack,
    "DynamicPipeUnpack": DynamicPipeUnpack,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "DynamicPipePack": "Dynamic Pipe Pack",
    "DynamicPipeUnpack": "Dynamic Pipe Unpack",
}

WEB_DIRECTORY = "./js"

__all__ = [
    "NODE_CLASS_MAPPINGS",
    "NODE_DISPLAY_NAME_MAPPINGS",
    "WEB_DIRECTORY",
]
