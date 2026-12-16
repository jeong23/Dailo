package com.dailo.app.repository;

import com.dailo.app.entity.Notice;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoticeRepository extends JpaRepository<Notice, Long> {

    List<Notice> findByPublishedTrueOrderByPinnedDescCreatedAtDesc(Pageable pageable);

    List<Notice> findByPublishedTrueAndPopupTrueOrderByCreatedAtDesc(Pageable pageable);

    List<Notice> findAllByOrderByPinnedDescCreatedAtDesc();
}
