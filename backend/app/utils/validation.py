REQUIRED_FIELDS = ["studentNo", "studentName", "courseCode", "courseName", "credit", "score", "semester", "teacher"]


def require_fields(payload, fields):
    return [field for field in fields if payload.get(field) in (None, "")]


def validate_score(score):
    try:
        value = float(score)
    except (TypeError, ValueError):
        return "成绩必须是数字"
    if value < 0 or value > 100:
        return "成绩必须在 0 到 100 之间"
    return None


def validate_credit(credit):
    try:
        value = float(credit)
    except (TypeError, ValueError):
        return "学分必须是数字"
    if value <= 0:
        return "学分必须大于 0"
    return None


def precheck_grade_item(item, index, existing_keys=None):
    errors = []
    warnings = []

    missing = require_fields(item, REQUIRED_FIELDS)
    if missing:
        errors.append(f"缺少必填字段: {', '.join(missing)}")

    if "score" in item and item["score"] not in (None, ""):
        score_error = validate_score(item["score"])
        if score_error:
            errors.append(score_error)

    if "credit" in item and item["credit"] not in (None, ""):
        credit_error = validate_credit(item["credit"])
        if credit_error:
            errors.append(credit_error)

    if "studentNo" in item and "courseCode" in item and "semester" in item:
        key = (item["studentNo"], item["courseCode"], item["semester"])
        if existing_keys and key in existing_keys:
            warnings.append("该学生该课程本学期成绩已存在于数据库中")

    return {
        "index": index,
        "item": item,
        "errors": errors,
        "warnings": warnings,
    }


def precheck_batch(grade_items, existing_grades=None):
    if not isinstance(grade_items, list):
        return {"valid": False, "message": "数据必须是数组格式", "results": []}

    existing_keys = set()
    if existing_grades:
        for g in existing_grades:
            existing_keys.add((g.student.student_no, g.course_code, g.semester))

    results = []
    seen_keys = {}

    for idx, item in enumerate(grade_items):
        result = precheck_grade_item(item, idx, existing_keys)
        if "studentNo" in item and "courseCode" in item and "semester" in item:
            key = (item["studentNo"], item["courseCode"], item["semester"])
            if key in seen_keys:
                result["warnings"].append(
                    f"与第 {seen_keys[key] + 1} 条数据重复（同同学号、课程代码和学期）"
                )
            else:
                seen_keys[key] = idx
        results.append(result)

    error_count = sum(1 for r in results if r["errors"])
    warning_count = sum(1 for r in results if r["warnings"])
    valid_count = sum(1 for r in results if not r["errors"])

    return {
        "valid": error_count == 0,
        "total": len(grade_items),
        "validCount": valid_count,
        "errorCount": error_count,
        "warningCount": warning_count,
        "results": results,
    }
