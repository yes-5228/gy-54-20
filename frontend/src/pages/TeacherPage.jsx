import { AlertCircle, AlertTriangle, CheckCircle, Save, Upload, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api/client";
import GradeTable from "../components/GradeTable";
import Notice from "../components/Notice";

const initialForm = {
  studentNo: "",
  studentName: "",
  major: "",
  className: "",
  courseCode: "",
  courseName: "",
  credit: 3,
  score: 85,
  semester: "2025-2026-2",
  teacher: "",
};

const sampleBatchData = [
  {
    studentNo: "2025001",
    studentName: "张三",
    major: "计算机科学与技术",
    className: "计科2501",
    courseCode: "CS101",
    courseName: "程序设计基础",
    credit: 4,
    score: 88,
    semester: "2025-2026-2",
    teacher: "李教授",
  },
  {
    studentNo: "2025002",
    studentName: "李四",
    major: "计算机科学与技术",
    className: "计科2501",
    courseCode: "CS101",
    courseName: "程序设计基础",
    credit: 4,
    score: 92,
    semester: "2025-2026-2",
    teacher: "李教授",
  },
];

function PrecheckResults({ precheck }) {
  if (!precheck) return null;

  return (
    <>
      <div className="precheck-summary">
        <div className="metric-box total">
          <strong>{precheck.total}</strong>
          <span>总记录数</span>
        </div>
        <div className="metric-box valid">
          <strong>{precheck.validCount}</strong>
          <span>有效记录</span>
        </div>
        <div className="metric-box errors">
          <strong>{precheck.errorCount}</strong>
          <span>错误数</span>
        </div>
        <div className="metric-box warnings">
          <strong>{precheck.warningCount}</strong>
          <span>警告数</span>
        </div>
      </div>

      <div className="precheck-results">
        {precheck.results.map((result) => {
          const hasError = result.errors.length > 0;
          const hasWarning = result.warnings.length > 0;
          const status = hasError ? "error" : hasWarning ? "warning" : "ok";
          const itemInfo = [result.item.studentName, result.item.studentNo, result.item.courseName]
            .filter(Boolean)
            .join(" · ");

          return (
            <div className={`precheck-item ${status}`} key={result.index}>
              <div className="precheck-item-title">
                <span className="row-num">第 {result.index + 1} 条</span>
                {hasError ? (
                  <AlertCircle size={16} color="#be123c" />
                ) : hasWarning ? (
                  <AlertTriangle size={16} color="#b45309" />
                ) : (
                  <CheckCircle size={16} color="#166534" />
                )}
                {itemInfo && <span className="item-info">{itemInfo}</span>}
              </div>
              {result.errors.length > 0 && (
                <ul className="error-list">
                  {result.errors.map((err, i) => (
                    <li key={i}>错误：{err}</li>
                  ))}
                </ul>
              )}
              {result.warnings.length > 0 && (
                <ul className="warning-list">
                  {result.warnings.map((warn, i) => (
                    <li key={i}>警告：{warn}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function TeacherPage() {
  const [form, setForm] = useState(initialForm);
  const [grades, setGrades] = useState([]);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("single");

  const [batchText, setBatchText] = useState(JSON.stringify(sampleBatchData, null, 2));
  const [precheck, setPrecheck] = useState(null);
  const [prechecking, setPrechecking] = useState(false);
  const [batchSubmitting, setBatchSubmitting] = useState(false);

  const loadGrades = async () => {
    setGrades(await api.listGrades());
  };

  useEffect(() => {
    loadGrades().catch((error) => setNotice({ type: "error", message: error.message }));
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createGrade(form);
      setNotice({ type: "success", message: "成绩已录入" });
      setForm({ ...initialForm, teacher: form.teacher, semester: form.semester });
      await loadGrades();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setSaving(false);
    }
  };

  const changeScore = async (gradeId, score) => {
    setGrades((items) => items.map((item) => (item.id === gradeId ? { ...item, score: Number(score) } : item)));
    try {
      const updated = await api.updateGrade(gradeId, { score });
      setGrades((items) => items.map((item) => (item.id === gradeId ? updated : item)));
    } catch (error) {
      setNotice({ type: "error", message: error.message });
      await loadGrades();
    }
  };

  const runPrecheck = async () => {
    setPrecheck(null);
    let gradeItems;
    try {
      gradeItems = JSON.parse(batchText);
    } catch (error) {
      setNotice({ type: "error", message: "JSON 格式错误，请检查数据格式" });
      return;
    }
    if (!Array.isArray(gradeItems)) {
      setNotice({ type: "error", message: "数据必须是数组格式" });
      return;
    }
    setPrechecking(true);
    try {
      const result = await api.precheckGrades(gradeItems);
      setPrecheck(result);
      if (result.valid) {
        setNotice({ type: "success", message: `预检通过：${result.validCount}/${result.total} 条记录有效` });
      } else {
        setNotice({ type: "error", message: `预检发现 ${result.errorCount} 条错误，请修正后再提交` });
      }
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setPrechecking(false);
    }
  };

  const submitBatch = async () => {
    let gradeItems;
    try {
      gradeItems = JSON.parse(batchText);
    } catch (error) {
      setNotice({ type: "error", message: "JSON 格式错误，请检查数据格式" });
      return;
    }
    setBatchSubmitting(true);
    try {
      const result = await api.createGradesBatch(gradeItems);
      setNotice({ type: "success", message: result.message || "批量录入成功" });
      setPrecheck(null);
      await loadGrades();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBatchSubmitting(false);
    }
  };

  const clearBatch = () => {
    setBatchText("");
    setPrecheck(null);
    setNotice(null);
  };

  const loadSample = () => {
    setBatchText(JSON.stringify(sampleBatchData, null, 2));
    setPrecheck(null);
  };

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>教师成绩录入</h1>
          <p>录入课程成绩，系统自动换算等级与绩点。支持批量预检，提前识别重复成绩、非法分数和缺少学生信息的数据。</p>
        </div>
      </header>

      <Notice notice={notice} />

      <div className="split-grid">
        <div className="panel">
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === "single" ? "active" : ""}`}
              onClick={() => setActiveTab("single")}
              type="button"
            >
              单条录入
            </button>
            <button
              className={`tab-btn ${activeTab === "batch" ? "active" : ""}`}
              onClick={() => setActiveTab("batch")}
              type="button"
            >
              批量录入（含预检）
            </button>
          </div>

          {activeTab === "single" && (
            <form className="form-grid" onSubmit={submit}>
              <label>
                学号
                <input value={form.studentNo} onChange={(event) => updateField("studentNo", event.target.value)} required />
              </label>
              <label>
                姓名
                <input value={form.studentName} onChange={(event) => updateField("studentName", event.target.value)} required />
              </label>
              <label>
                专业
                <input value={form.major} onChange={(event) => updateField("major", event.target.value)} />
              </label>
              <label>
                班级
                <input value={form.className} onChange={(event) => updateField("className", event.target.value)} />
              </label>
              <label>
                课程代码
                <input value={form.courseCode} onChange={(event) => updateField("courseCode", event.target.value)} required />
              </label>
              <label>
                课程名称
                <input value={form.courseName} onChange={(event) => updateField("courseName", event.target.value)} required />
              </label>
              <label>
                学分
                <input min="0.5" step="0.5" type="number" value={form.credit} onChange={(event) => updateField("credit", event.target.value)} required />
              </label>
              <label>
                成绩
                <input min="0" max="100" type="number" value={form.score} onChange={(event) => updateField("score", event.target.value)} required />
              </label>
              <label>
                学期
                <input value={form.semester} onChange={(event) => updateField("semester", event.target.value)} required />
              </label>
              <label>
                任课教师
                <input value={form.teacher} onChange={(event) => updateField("teacher", event.target.value)} required />
              </label>
              <button className="primary-action" disabled={saving} type="submit">
                <Save size={18} />
                {saving ? "保存中" : "保存成绩"}
              </button>
            </form>
          )}

          {activeTab === "batch" && (
            <div className="form-grid">
              <label style={{ gridColumn: "1 / -1" }}>
                批量成绩数据（JSON 数组格式）
                <textarea
                  className="batch-textarea"
                  value={batchText}
                  onChange={(event) => setBatchText(event.target.value)}
                  placeholder='[{"studentNo":"","studentName":"","courseCode":"","courseName":"","credit":3,"score":85,"semester":"","teacher":""}]'
                />
              </label>
              <div className="batch-actions">
                <button className="secondary-action" onClick={loadSample} type="button">
                  示例数据
                </button>
                <button className="secondary-action" onClick={clearBatch} type="button">
                  清空
                </button>
                <button className="secondary-action" disabled={prechecking} onClick={runPrecheck} type="button">
                  <Search size={16} />
                  {prechecking ? "预检中..." : "预检数据"}
                </button>
                <button
                  className="primary-action"
                  disabled={batchSubmitting || !precheck || !precheck.valid}
                  onClick={submitBatch}
                  type="button"
                >
                  <Upload size={18} />
                  {batchSubmitting ? "提交中..." : "批量录入"}
                </button>
              </div>
              <PrecheckResults precheck={precheck} />
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>最近成绩</h2>
          </div>
          <GradeTable grades={grades} onScoreChange={changeScore} />
        </div>
      </div>
    </section>
  );
}
