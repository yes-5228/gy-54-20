from flask import Blueprint, jsonify, request

from ..models import Grade
from ..services.grade_service import create_grade, create_grades_batch, list_grades, precheck_grades, update_grade
from ..utils.validation import REQUIRED_FIELDS, require_fields, validate_score

grades_bp = Blueprint("grades", __name__)


@grades_bp.get("")
def index():
    return jsonify([grade.to_dict() for grade in list_grades()])


@grades_bp.post("")
def create():
    payload = request.get_json() or {}
    missing = require_fields(payload, REQUIRED_FIELDS)
    if missing:
        return jsonify({"message": f"缺少字段: {', '.join(missing)}"}), 400

    error = validate_score(payload["score"])
    if error:
        return jsonify({"message": error}), 400

    grade = create_grade(payload)
    return jsonify(grade.to_dict()), 201


@grades_bp.post("/precheck")
def precheck():
    payload = request.get_json() or {}
    grade_items = payload.get("grades", [])
    if not isinstance(grade_items, list) or not grade_items:
        return jsonify({"message": "请提供成绩数据数组"}), 400

    result = precheck_grades(grade_items)
    return jsonify(result)


@grades_bp.post("/batch")
def create_batch():
    payload = request.get_json() or {}
    grade_items = payload.get("grades", [])
    if not isinstance(grade_items, list) or not grade_items:
        return jsonify({"message": "请提供成绩数据数组"}), 400

    precheck_result = precheck_grades(grade_items)
    if not precheck_result["valid"]:
        return jsonify({"message": "数据存在错误，请先修正后再提交", "precheck": precheck_result}), 400

    try:
        created = create_grades_batch(grade_items)
        return jsonify({
            "message": f"成功录入 {len(created)} 条成绩",
            "count": len(created),
            "grades": [g.to_dict() for g in created],
        }), 201
    except Exception as e:
        return jsonify({"message": f"批量录入失败: {str(e)}"}), 500


@grades_bp.put("/<int:grade_id>")
def update(grade_id):
    grade = Grade.query.get_or_404(grade_id)
    payload = request.get_json() or {}
    if "score" in payload:
        error = validate_score(payload["score"])
        if error:
            return jsonify({"message": error}), 400

    return jsonify(update_grade(grade, payload).to_dict())
