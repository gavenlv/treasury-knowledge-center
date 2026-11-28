package com.treasury.knowledge.catalog;

public record VideoLink(String title, String url, String speaker, String duration, String summary,
                        String titleZh, String summaryZh) {

    public VideoLink withTranslations(String titleZh, String summaryZh) {
        return new VideoLink(title, url, speaker, duration, summary,
                titleZh == null ? this.titleZh : titleZh,
                summaryZh == null ? this.summaryZh : summaryZh);
    }
}
