"""Offline jaw reduction and measurement in a mesh's bind space."""
from math import cos, isfinite, sin


def jaw_mask(parents, jaw, joints, *, root=None):
    """Mark the jaw subtree in skin palette order, before collapsing joints.

    parents maps node IDs to parent IDs, including intermediate non-joints.
    root is the sentinel above a tree, never a node ID. IDs need not be numeric.
    """
    if root in parents or jaw not in parents:
        raise ValueError("invalid root sentinel or missing jaw")
    mask = {root: False}

    def contains(node):
        path = {}
        while node not in mask:
            if node in path or node not in parents:
                raise ValueError(f"broken parent chain at {node!r}")
            path[node] = None
            node = parents[node]
        inside = mask[node]
        for item in reversed(path):
            inside = inside or item == jaw
            mask[item] = inside
        return inside

    contains(jaw)
    return tuple(contains(node) for node in joints)


def lip_gap(upper, lower, pivot, angle, upper_weight, lower_weight):
    """Signed upper minus lower height after a weighted hinge turn in radians.

    Project each point to (forward, up) in the hinge plane before calling.
    Positive separation means open. Units follow the input points.
    """
    forward, up = pivot
    if not all(map(isfinite, (forward, up, angle))):
        raise ValueError("invalid hinge")
    s, c = sin(angle), cos(angle) - 1

    def height(point, weight):
        y, z = point
        if not (isfinite(y) and isfinite(z) and 0 <= weight <= 1):
            raise ValueError("invalid lip point or jaw weight")
        return z + weight * (s * (y - forward) + c * (z - up))

    return height(upper, upper_weight) - height(lower, lower_weight)
