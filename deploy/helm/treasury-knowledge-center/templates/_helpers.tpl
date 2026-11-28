{{- define "tkc.name" -}}
treasury-knowledge-center
{{- end -}}

{{- define "tkc.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "tkc.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "tkc.labels" -}}
app.kubernetes.io/name: {{ include "tkc.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
{{- end -}}

{{- define "tkc.selectorLabels" -}}
app.kubernetes.io/name: {{ include "tkc.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{- define "tkc.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{- default (include "tkc.fullname" .) .Values.serviceAccount.name -}}
{{- else -}}
{{- default "default" .Values.serviceAccount.name -}}
{{- end -}}
{{- end -}}

{{- define "tkc.secretName" -}}
{{- if .Values.secretManager.existingSecret -}}
{{- .Values.secretManager.existingSecret -}}
{{- else -}}
{{- printf "%s-secrets" (include "tkc.fullname" .) -}}
{{- end -}}
{{- end -}}
